import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  Video,
  Split,
  Layers,
  Maximize2,
  Zap,
  Radio,
  CheckCircle2,
  AlertCircle,
  Volume2,
  Sparkles,
  RefreshCw,
  Headphones,
  Wrench,
} from 'lucide-react';
import { SourceId, LayoutMode } from '../types';

interface StudioCamNarrationBarProps {
  onAttachStreamToCam1: (stream: MediaStream | null) => void;
  pvwSourceId: SourceId;
  pgmSourceId: SourceId;
  pipSourceId: SourceId;
  layoutMode: LayoutMode;
  onSelectPvw: (id: SourceId) => void;
  onSelectPgm: (id: SourceId) => void;
  onSelectPip: (id: SourceId) => void;
  onSetLayoutMode: (mode: LayoutMode) => void;
  onExecuteCut: () => void;
  isAudioUnmuted: boolean;
  onToggleAudioUnmute: () => void;
}

export const StudioCamNarrationBar: React.FC<StudioCamNarrationBarProps> = ({
  onAttachStreamToCam1,
  pvwSourceId,
  layoutMode,
  onSelectPvw,
  onSelectPip,
  onSetLayoutMode,
  onExecuteCut,
  isAudioUnmuted,
  onToggleAudioUnmute,
}) => {
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [peakLevel, setPeakLevel] = useState(0);
  const [freqBands, setFreqBands] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const [micError, setMicError] = useState<string | null>(null);
  const [availableMics, setAvailableMics] = useState<MediaDeviceInfo[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>('');
  const [activeMicLabel, setActiveMicLabel] = useState<string>('');
  const [micSampleRate, setMicSampleRate] = useState<number>(48000);
  const [isLoopbackListening, setIsLoopbackListening] = useState(false);
  const [isTestTonePlaying, setIsTestTonePlaying] = useState(false);
  const [isDiagnosticModalOpen, setIsDiagnosticModalOpen] = useState(false);
  const [silenceWarning, setSilenceWarning] = useState(false);

  const activeStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const loopbackGainRef = useRef<GainNode | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const scanAudioDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        setMicError('Tu navegador no soporta enumeración de dispositivos de audio.');
        return;
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter((d) => d.kind === 'audioinput');
      setAvailableMics(audioInputs);
      if (audioInputs.length > 0 && !selectedMicId) {
        setSelectedMicId(audioInputs[0].deviceId);
      }
    } catch (err) {
      console.warn('No se pudieron listar los dispositivos de audio:', err);
    }
  }, [selectedMicId]);

  useEffect(() => {
    scanAudioDevices();
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', scanAudioDevices);
    }
    return () => {
      if (navigator.mediaDevices && navigator.mediaDevices.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', scanAudioDevices);
      }
    };
  }, [scanAudioDevices]);

  const cleanupAudio = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearInterval(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (oscillatorRef.current) {
      try {
        oscillatorRef.current.stop();
        oscillatorRef.current.disconnect();
      } catch {
        // ignore
      }
      oscillatorRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }
    if (activeStreamRef.current) {
      activeStreamRef.current.getTracks().forEach((t) => t.stop());
      activeStreamRef.current = null;
    }
    setIsLoopbackListening(false);
    setIsTestTonePlaying(false);
    setAudioLevel(0);
    setPeakLevel(0);
    setFreqBands([0, 0, 0, 0, 0, 0, 0, 0]);
    setSilenceWarning(false);
  };

  const setupAudioAnalyzer = (stream: MediaStream) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx({ latencyHint: 'interactive' });
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 32;
      analyser.smoothingTimeConstant = 0.3;
      source.connect(analyser);

      const loopGain = ctx.createGain();
      loopGain.gain.value = 0;
      source.connect(loopGain);
      loopGain.connect(ctx.destination);

      audioContextRef.current = ctx;
      analyserRef.current = analyser;
      loopbackGainRef.current = loopGain;
      setMicSampleRate(ctx.sampleRate || 48000);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      let localPeak = 0;
      let consecutiveZeroCount = 0;

      const updateAudioLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        const bands: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
        const step = Math.floor(dataArray.length / 8);

        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
          const bIdx = Math.min(7, Math.floor(i / (step || 1)));
          bands[bIdx] = Math.max(bands[bIdx], dataArray[i]);
        }

        const avg = sum / dataArray.length;
        const currentLvl = Math.min(100, Math.round((avg / 128) * 100));

        if (currentLvl > localPeak) {
          localPeak = currentLvl;
        } else {
          localPeak = Math.max(0, localPeak - 1.5);
        }

        if (currentLvl === 0) {
          consecutiveZeroCount++;
          if (consecutiveZeroCount > 180) {
            setSilenceWarning(true);
          }
        } else {
          consecutiveZeroCount = 0;
          setSilenceWarning(false);
        }

        setAudioLevel(currentLvl);
        setPeakLevel(Math.round(localPeak));
        setFreqBands(bands.map((b) => Math.round((b / 255) * 100)));

        animFrameRef.current = requestAnimationFrame(updateAudioLevel);
      };

      updateAudioLevel();
    } catch (err) {
      console.warn('Audio analyser notice:', err);
    }
  };

  const handleConnectHardware = async (withVideo: boolean) => {
    setMicError(null);
    cleanupAudio();

    try {
      const constraints: MediaStreamConstraints = {
        audio: selectedMicId
          ? {
              deviceId: { exact: selectedMicId },
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            }
          : {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
        video: withVideo
          ? {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 },
            }
          : false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      activeStreamRef.current = stream;

      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        setActiveMicLabel(audioTrack.label || 'Micrófono Predeterminado del Sistema');
      }

      onAttachStreamToCam1(stream);
      setIsMicActive(true);
      setIsWebcamActive(withVideo);

      setupAudioAnalyzer(stream);
      await scanAudioDevices();
    } catch (err: unknown) {
      console.error('Error al conectar hardware:', err);
      const errorMsg = err instanceof Error ? err.name : 'UnknownError';

      if (errorMsg === 'NotAllowedError' || errorMsg === 'PermissionDeniedError') {
        setMicError(
          'Permiso denegado: El navegador bloqueó el acceso al micrófono. Haz clic en el icono del candado o cámara en la barra de direcciones y selecciona "Permitir".'
        );
      } else if (errorMsg === 'NotFoundError' || errorMsg === 'DevicesNotFoundError') {
        setMicError(
          'Micrófono no encontrado: No se detectó ningún micrófono conectado o está desconectado físicamente.'
        );
      } else if (errorMsg === 'NotReadableError' || errorMsg === 'TrackStartError') {
        setMicError(
          'Micrófono ocupado: Otra aplicación está usando el micrófono en este momento. Ciérrala y reintenta.'
        );
      } else {
        if (withVideo) {
          handleConnectHardware(false);
          return;
        }
        setMicError('Error al inicializar el micrófono. Verifica la conexión física.');
      }
    }
  };

  const handleToggleLoopback = () => {
    if (!loopbackGainRef.current || !audioContextRef.current) return;
    if (isLoopbackListening) {
      loopbackGainRef.current.gain.setValueAtTime(0, audioContextRef.current.currentTime);
      setIsLoopbackListening(false);
    } else {
      loopbackGainRef.current.gain.setValueAtTime(0.85, audioContextRef.current.currentTime);
      setIsLoopbackListening(true);
    }
  };

  const handleToggleTestTone = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }
      const ctx = audioContextRef.current;

      if (isTestTonePlaying) {
        if (oscillatorRef.current) {
          oscillatorRef.current.stop();
          oscillatorRef.current.disconnect();
          oscillatorRef.current = null;
        }
        setIsTestTonePlaying(false);
      } else {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1000, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        oscillatorRef.current = osc;
        setIsTestTonePlaying(true);
      }
    } catch (err) {
      console.warn('Error test tone:', err);
    }
  };

  useEffect(() => {
    return () => {
      cleanupAudio();
    };
  }, []);

  const handleActivateNewsNarrationSplit = () => {
    onSelectPvw('external');
    onSelectPip('cam1');
    onSetLayoutMode('split');
    if (!isAudioUnmuted) onToggleAudioUnmute();
  };

  const handleActivateNewsNarrationPip = () => {
    onSelectPvw('external');
    onSelectPip('cam1');
    onSetLayoutMode('pip');
    if (!isAudioUnmuted) onToggleAudioUnmute();
  };

  const handleActivateReporterFullScreen = () => {
    onSelectPvw('cam1');
    onSetLayoutMode('full');
    if (!isAudioUnmuted) onToggleAudioUnmute();
  };

  return (
    <div className="w-full bg-[#123550] border-2 border-[#254e73] rounded-2xl p-4 sm:p-5 my-4 select-none shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between pb-3.5 mb-4 border-b border-[#2a547a] gap-3">
        <div className="inline-flex items-center gap-3">
          <Radio className="w-5 h-5 text-emerald-400 animate-pulse shrink-0" />
          <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide flex flex-wrap items-center gap-2.5">
            <span>Consola y Diagnóstico de Micrófono (Estudio Central)</span>
            <span className="bg-[#0b2236] text-[#F8B133] border border-[#F8B133]/50 text-[13px] px-3 py-1 rounded-xl font-bold hidden sm:inline">
              Narrador / Presentador
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[13px] sm:text-sm">
          <button
            type="button"
            onClick={() => setIsDiagnosticModalOpen(!isDiagnosticModalOpen)}
            className="inline-flex items-center gap-2 bg-[#0b2236] hover:bg-[#1a496d] text-white border border-[#35648c] px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer"
          >
            <Wrench className="w-4 h-4 text-[#F8B133] shrink-0" />
            <span>{isDiagnosticModalOpen ? 'Ocultar Pruebas' : 'Probador de Hardware'}</span>
          </button>

          {isMicActive ? (
            <span className="inline-flex items-center gap-2 bg-emerald-600 text-white border border-emerald-400 px-3.5 py-2 rounded-xl font-bold text-[13px]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Mic Conectado y Activo</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 bg-[#F8B133] text-[#123550] border border-[#F8B133] px-3.5 py-2 rounded-xl font-extrabold text-[13px]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Mic en Espera</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
        {/* 1. Hardware Connection & Live Signal Meter */}
        <div className="bg-[#0b2236] p-4 rounded-xl border border-[#2a547a] flex flex-col gap-3">
          <div className="font-bold text-sm uppercase flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[#F8B133] font-extrabold">
              <Mic className="w-4 h-4 shrink-0" />
              <span>1. Conexión del Micrófono</span>
            </span>
            {isMicActive && (
              <span
                className={`text-[13px] font-extrabold px-2.5 py-0.5 rounded-xl border ${
                  audioLevel > 75
                    ? 'bg-red-600 text-white border-red-400'
                    : audioLevel > 20
                    ? 'bg-emerald-600 text-white border-emerald-400'
                    : 'bg-[#123550] text-slate-200 border-[#35648c]'
                }`}
              >
                VU: {audioLevel}% · Pico: {peakLevel}%
              </span>
            )}
          </div>

          {availableMics.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] text-slate-200 font-bold flex items-center justify-between gap-2">
                <span>Dispositivo de entrada:</span>
                <button
                  type="button"
                  onClick={scanAudioDevices}
                  className="text-[#F8B133] hover:underline inline-flex items-center gap-1 font-bold cursor-pointer"
                  title="Volver a buscar micrófonos conectados"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Re-escanear</span>
                </button>
              </label>
              <select
                value={selectedMicId}
                onChange={(e) => {
                  setSelectedMicId(e.target.value);
                  if (isMicActive) {
                    setTimeout(() => handleConnectHardware(isWebcamActive), 50);
                  }
                }}
                className="w-full bg-white text-[#123550] text-sm font-semibold border border-slate-300 rounded-xl px-3 py-2.5 focus:border-[#F8B133] focus:outline-none"
              >
                {availableMics.map((mic, idx) => (
                  <option key={mic.deviceId || idx} value={mic.deviceId}>
                    {mic.label || `Micrófono ${idx + 1} (${mic.deviceId.slice(0, 8)}...)`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleConnectHardware(false)}
              className={`py-2.5 px-3 rounded-xl font-extrabold text-[13px] sm:text-sm uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-all shadow cursor-pointer border ${
                isMicActive && !isWebcamActive
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                  : 'bg-[#123550] hover:bg-[#1a496d] text-white border-[#35648c]'
              }`}
              title="Activar únicamente el micrófono para narrar sin abrir la cámara web"
            >
              <Mic className="w-4 h-4 text-[#F8B133] shrink-0" />
              <span>Solo Mic</span>
            </button>

            <button
              type="button"
              onClick={() => handleConnectHardware(true)}
              className={`py-2.5 px-3 rounded-xl font-extrabold text-[13px] sm:text-sm uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-all shadow cursor-pointer border ${
                isWebcamActive
                  ? 'bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] border-[#F8B133]'
                  : 'bg-[#123550] hover:bg-[#1a496d] text-white border-[#35648c]'
              }`}
              title="Activar cámara web y micrófono juntos para salir en vivo en video"
            >
              <Video className="w-4 h-4 shrink-0" />
              <span>Cámara + Mic</span>
            </button>
          </div>

          {/* Real-time Audio VU Meter */}
          <div className="flex flex-col gap-1.5 mt-1">
            <div className="flex items-center justify-between text-[13px] text-slate-200 font-bold">
              <span>Nivel de señal entrada:</span>
              <span className="text-emerald-400 font-extrabold">
                {audioLevel === 0 ? 'Sin señal' : `${audioLevel} dBFS`}
              </span>
            </div>
            <div className="w-full bg-[#123550] h-3.5 rounded-xl overflow-hidden border border-[#2a547a] relative flex items-center p-0.5">
              <div
                className={`h-full rounded-lg transition-all duration-75 relative z-10 ${
                  audioLevel > 80
                    ? 'bg-gradient-to-r from-emerald-500 via-[#F8B133] to-red-500'
                    : audioLevel > 40
                    ? 'bg-gradient-to-r from-emerald-500 to-[#F8B133]'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.max(2, audioLevel)}%` }}
              />
              {peakLevel > 0 && (
                <div
                  className="absolute top-0 bottom-0 w-1 bg-white z-20"
                  style={{ left: `${Math.min(99, peakLevel)}%` }}
                />
              )}
            </div>
          </div>

          {/* Frequency Spectrum */}
          <div className="flex items-end justify-between h-8 bg-[#071624] rounded-xl p-1.5 border border-[#2a547a] gap-1.5">
            {freqBands.map((val, idx) => (
              <div
                key={idx}
                className="flex-1 bg-gradient-to-t from-emerald-500 via-[#F8B133] to-red-500 rounded-sm transition-all duration-75"
                style={{ height: `${Math.max(12, val)}%` }}
              />
            ))}
          </div>

          {isMicActive && silenceWarning && (
            <div className="text-[13px] text-[#123550] font-semibold bg-[#F8B133] p-3 rounded-xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Micrófono en silencio:</strong> Revisa si el cable o diadema tiene mute físico o sube la ganancia en el sistema operativo.
              </span>
            </div>
          )}

          {micError && (
            <div className="text-[13px] text-white bg-red-600 p-3 rounded-xl flex items-start gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{micError}</span>
            </div>
          )}
        </div>

        {/* 2. Narration Presets */}
        <div className="bg-[#0b2236] p-4 rounded-xl border border-[#2a547a] flex flex-col gap-3 lg:col-span-2">
          <div className="font-bold text-sm uppercase flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[#F8B133] font-extrabold">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>2. Modos de Narración en Vivo (Conmutación Directa)</span>
            </span>
            <span className="text-[13px] text-slate-200">Señal + Voz de Estudio</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleActivateNewsNarrationSplit}
              className={`p-3.5 rounded-xl border text-left flex flex-col justify-between gap-2 transition-all cursor-pointer ${
                layoutMode === 'split' && pvwSourceId === 'external'
                  ? 'bg-[#F8B133] border-[#F8B133] text-[#123550] shadow-md'
                  : 'bg-[#123550] border-[#35648c] text-white hover:border-[#F8B133]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold uppercase inline-flex items-center gap-2">
                  <Split className="w-4 h-4 shrink-0" />
                  <span>Dividida</span>
                </span>
                <span className="text-[13px] bg-red-600 text-white font-bold px-2 py-0.5 rounded-lg">
                  50/50
                </span>
              </div>
              <p
                className={`text-[13px] leading-snug ${
                  layoutMode === 'split' && pvwSourceId === 'external'
                    ? 'text-[#123550] font-semibold'
                    : 'text-slate-200'
                }`}
              >
                Señal externa a un lado y presentador narrando al otro.
              </p>
            </button>

            <button
              type="button"
              onClick={handleActivateNewsNarrationPip}
              className={`p-3.5 rounded-xl border text-left flex flex-col justify-between gap-2 transition-all cursor-pointer ${
                layoutMode === 'pip' && pvwSourceId === 'external'
                  ? 'bg-[#F8B133] border-[#F8B133] text-[#123550] shadow-md'
                  : 'bg-[#123550] border-[#35648c] text-white hover:border-[#F8B133]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold uppercase inline-flex items-center gap-2">
                  <Layers className="w-4 h-4 shrink-0" />
                  <span>Recuadro PiP</span>
                </span>
                <span className="text-[13px] bg-[#0b2236] text-[#F8B133] border border-[#F8B133]/50 font-bold px-2 py-0.5 rounded-lg">
                  Esquina
                </span>
              </div>
              <p
                className={`text-[13px] leading-snug ${
                  layoutMode === 'pip' && pvwSourceId === 'external'
                    ? 'text-[#123550] font-semibold'
                    : 'text-slate-200'
                }`}
              >
                Señal principal con ventana flotante del narrador en vivo.
              </p>
            </button>

            <button
              type="button"
              onClick={handleActivateReporterFullScreen}
              className={`p-3.5 rounded-xl border text-left flex flex-col justify-between gap-2 transition-all cursor-pointer ${
                layoutMode === 'full' && pvwSourceId === 'cam1'
                  ? 'bg-[#F8B133] border-[#F8B133] text-[#123550] shadow-md'
                  : 'bg-[#123550] border-[#35648c] text-white hover:border-[#F8B133]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold uppercase inline-flex items-center gap-2">
                  <Maximize2 className="w-4 h-4 shrink-0" />
                  <span>Estudio Solo</span>
                </span>
                <span className="text-[13px] bg-emerald-600 text-white font-bold px-2 py-0.5 rounded-lg">
                  100%
                </span>
              </div>
              <p
                className={`text-[13px] leading-snug ${
                  layoutMode === 'full' && pvwSourceId === 'cam1'
                    ? 'text-[#123550] font-semibold'
                    : 'text-slate-200'
                }`}
              >
                Estudio central a pantalla completa para conducción corporativa.
              </p>
            </button>
          </div>

          {/* Hardware Return & Direct Cut */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#2a547a]">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleLoopback}
                disabled={!isMicActive}
                className={`text-[13px] sm:text-sm font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-2 transition-all border cursor-pointer ${
                  isLoopbackListening
                    ? 'bg-emerald-600 text-white border-emerald-400'
                    : 'bg-[#123550] text-white border-[#35648c] hover:bg-[#1a496d] disabled:opacity-40'
                }`}
                title="Escucha el retorno de tu micrófono por los audífonos"
              >
                <Headphones className="w-4 h-4 shrink-0" />
                <span>
                  {isLoopbackListening ? 'Retorno de Voz Activo' : 'Probar Retorno (Audífonos)'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleTestTone}
                className={`text-[13px] sm:text-sm font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-2 transition-all border cursor-pointer ${
                  isTestTonePlaying
                    ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold animate-pulse'
                    : 'bg-[#123550] text-white border-[#35648c] hover:bg-[#1a496d]'
                }`}
                title="Genera un tono de calibración de 1000 Hz"
              >
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>{isTestTonePlaying ? 'Tono 1 kHz Sonando' : 'Tono de Prueba (1 kHz)'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onExecuteCut}
              className="bg-red-600 hover:bg-red-500 text-white font-extrabold text-[13px] sm:text-sm px-4 py-2.5 rounded-xl shadow-md border border-red-400 inline-flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>Pasar al Aire Ya (PGM)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hardware Diagnostic Drawer */}
      {isDiagnosticModalOpen && (
        <div className="mt-4 p-4 bg-[#0b2236] border border-[#2a547a] rounded-xl text-sm flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between pb-2.5 border-b border-[#2a547a] gap-2">
            <span className="text-[#F8B133] font-extrabold inline-flex items-center gap-2 text-base">
              <Wrench className="w-4 h-4 shrink-0" />
              <span>Reporte de Diagnóstico de Micrófono y Entradas</span>
            </span>
            <span className="text-[13px] text-slate-200 font-semibold">
              Tasa de muestreo: {micSampleRate} Hz
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
            <div className="bg-[#123550] p-3 rounded-xl border border-[#35648c]">
              <span className="text-[#F8B133] font-bold block">1. Hardware Detectado:</span>
              <strong className="text-white block mt-1 truncate">
                {activeMicLabel ||
                  (availableMics.length > 0
                    ? availableMics[0].label || 'Dispositivo de Entrada'
                    : 'Ninguno seleccionado')}
              </strong>
              <span className="text-emerald-300 mt-1 block font-semibold">
                Total micrófonos en equipo: {availableMics.length}
              </span>
            </div>

            <div className="bg-[#123550] p-3 rounded-xl border border-[#35648c]">
              <span className="text-[#F8B133] font-bold block">2. Estado de Señal Física:</span>
              <strong
                className={`block mt-1 ${
                  audioLevel > 0 ? 'text-emerald-300' : 'text-white'
                }`}
              >
                {isMicActive
                  ? audioLevel > 0
                    ? 'Recibiendo ondas de voz'
                    : 'En silencio (0%)'
                  : 'Desconectado / Inactivo'}
              </strong>
              <span className="text-slate-200 mt-1 block">Pico máximo: {peakLevel}%</span>
            </div>

            <div className="bg-[#123550] p-3 rounded-xl border border-[#35648c]">
              <span className="text-[#F8B133] font-bold block">3. Guía Rápida de Audio:</span>
              <ul className="text-slate-200 list-disc list-inside space-y-1 mt-1">
                <li>Verifica el conector USB o 3.5 mm del micrófono.</li>
                <li>Comprueba que no esté activo un botón físico de mute.</li>
                <li>Permite el uso de micrófono en los permisos del navegador.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
