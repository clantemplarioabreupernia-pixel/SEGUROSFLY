import React, { useEffect, useRef, useState } from 'react';
import { SourceId, LayoutMode, LowerThirdConfig, Channel } from '../types';
import { CURATED_CHANNELS } from '../data/curatedChannels';
import { renderProgramCanvas, ActiveTravelSlotInfo } from '../utils/canvasRenderer';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Disc,
  Download,
  Eye,
  EyeOff,
  Bell,
  BellOff,
  Grid,
} from 'lucide-react';
import Hls from 'hls.js';
import {
  getAcousticAudioEnabled,
  toggleAcousticAudio,
  subscribeAcousticAudioState,
} from '../utils/segurosFlyAudioPulse';

export const CleanBroadcastPopoutView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isAudioUnmuted, setIsAudioUnmuted] = useState(true);
  const [showBugLogo, setShowBugLogo] = useState(true);
  const [showTicker, setShowTicker] = useState(true);
  const [showSafeAreas, setShowSafeAreas] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isAcousticOn, setIsAcousticOn] = useState(getAcousticAudioEnabled());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return subscribeAcousticAudioState((enabled) => setIsAcousticOn(enabled));
  }, []);

  const [pgmSourceId, setPgmSourceId] = useState<SourceId>('external');
  const [pvwSourceId, setPvwSourceId] = useState<SourceId>('external');
  const [pipSourceId, setPipSourceId] = useState<SourceId>('cam2');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('full');
  const [isStartupCover, setIsStartupCover] = useState<boolean>(true);
  const [activeTravelSlot, setActiveTravelSlot] = useState<ActiveTravelSlotInfo | null>(null);
  const [activeMediaUrl, setActiveMediaUrl] = useState<string>(() => {
    try {
      return (
        localStorage.getItem('SEGUROSFLY_tv_active_media_url') ||
        '/media-segurosfly/viaje-1.mp4'
      );
    } catch {
      return '/media-segurosfly/viaje-1.mp4';
    }
  });
  const [activeProgUrl, setActiveProgUrl] = useState<string>(() => {
    try {
      return (
        localStorage.getItem('SEGUROSFLY_tv_active_prog_url') ||
        '/media-segurosfly/viaje-1.mp4'
      );
    } catch {
      return '/media-segurosfly/viaje-1.mp4';
    }
  });

  const [lowerThird, setLowerThird] = useState<LowerThirdConfig>({
    enabled: true,
    title: 'SEGUROSFLY TV // ASISTENCIA AL VIAJERO +190 PAÍSES',
    subtitle: 'PLANES SMART, PLUS SCHENGEN Y MAX • WHATSAPP +1 936 548 6775',
    location: 'COBERTURA GLOBAL 24/7 • segurosfly.com',
    theme: 'SEGUROSFLY',
    maskHeight: 'tall_broadcast',
  });

  const [tickerText, setTickerText] = useState(
    'SEGUROSFLY TV // CANAL OFICIAL DE ASISTENCIA AL VIAJERO 24/7 EN +190 PAÍSES • WHATSAPP +1 936 548 6775'
  );
  const [tickerOffset, setTickerOffset] = useState(0);

  const videoCam1Ref = useRef<HTMLVideoElement | null>(null);
  const videoCam2Ref = useRef<HTMLVideoElement | null>(null);
  const videoExtRef = useRef<HTMLVideoElement | null>(null);
  const videoMediaRef = useRef<HTMLVideoElement | null>(null);
  const sourcesMapRef = useRef<Map<SourceId, HTMLVideoElement | null>>(new Map());

  const [currentChannel, setCurrentChannel] = useState<Channel>(CURATED_CHANNELS[0]);
  const hlsInstanceRef = useRef<Hls | null>(null);

  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('SEGUROSFLY_mcr_sync_channel');
      bc.onmessage = (event) => {
        const data = event.data;
        if (!data) return;
        if (data.type === 'SYNC_STATE') {
          if (data.pgmSourceId) setPgmSourceId(data.pgmSourceId);
          if (data.pvwSourceId) setPvwSourceId(data.pvwSourceId);
          if (data.pipSourceId) setPipSourceId(data.pipSourceId);
          if (data.layoutMode) setLayoutMode(data.layoutMode);
          if (data.lowerThird) setLowerThird(data.lowerThird);
          if (data.tickerText) setTickerText(data.tickerText);
          if (data.showBugLogo !== undefined) setShowBugLogo(data.showBugLogo);
          if (data.isStartupCover !== undefined) setIsStartupCover(data.isStartupCover);
          if (data.activeTravelSlot !== undefined) setActiveTravelSlot(data.activeTravelSlot);
          if (data.currentChannel) setCurrentChannel(data.currentChannel);
          if (data.mediaUrl) {
            setActiveMediaUrl(data.mediaUrl);
          }
          if (data.progUrl) {
            setActiveProgUrl(data.progUrl);
          }
        }
      };
      bc.postMessage({ type: 'REQUEST_INITIAL_STATE' });
    } catch {
      // ignore
    }

    return () => {
      if (bc) bc.close();
    };
  }, []);

  useEffect(() => {
    sourcesMapRef.current.set('cam1', videoCam1Ref.current);
    sourcesMapRef.current.set('cam2', videoCam2Ref.current);
    sourcesMapRef.current.set('external', videoExtRef.current);
    sourcesMapRef.current.set('media', videoMediaRef.current);
  }, []);

  const playPopoutVideoSafely = (video: HTMLVideoElement, wantUnmuted: boolean) => {
    video.muted = !wantUnmuted;
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });
  };

  useEffect(() => {
    const video = videoMediaRef.current;
    if (!video || !activeMediaUrl) return;
    if (video.getAttribute('data-src') !== activeMediaUrl) {
      video.setAttribute('data-src', activeMediaUrl);
      video.src = activeMediaUrl;
      video.load();
    }
    video.loop = true;
    playPopoutVideoSafely(video, isAudioUnmuted);
  }, [activeMediaUrl, isAudioUnmuted]);

  useEffect(() => {
    const video = videoExtRef.current;
    if (!video) return;

    const streamUrl = activeProgUrl || currentChannel.streamUrl || currentChannel.url || '';
    if (hlsInstanceRef.current) {
      hlsInstanceRef.current.destroy();
      hlsInstanceRef.current = null;
    }

    if (Hls.isSupported() && streamUrl.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        playPopoutVideoSafely(video, isAudioUnmuted);
      });
      hlsInstanceRef.current = hls;
    } else {
      const resolvedUrl = streamUrl || currentChannel.fallbackUrl || '/media-segurosfly/viaje-1.mp4';
      const isFiveVideoPlaylist = /^\/media-segurosfly\/viaje-[1-5]\.mp4$/i.test(resolvedUrl);
      if (video.getAttribute('data-src') !== resolvedUrl) {
        video.setAttribute('data-src', resolvedUrl);
        video.src = resolvedUrl;
        video.load();
      }
      video.loop = !isFiveVideoPlaylist;
      video.onended = isFiveVideoPlaylist
        ? () => {
            const match = resolvedUrl.match(/viaje-([1-5])\.mp4/i);
            const curNum = match ? parseInt(match[1], 10) : 1;
            const nextNum = (curNum % 5) + 1;
            setActiveProgUrl(`/media-segurosfly/viaje-${nextNum}.mp4`);
          }
        : null;
      playPopoutVideoSafely(video, isAudioUnmuted);
    }

    return () => {
      if (hlsInstanceRef.current) {
        hlsInstanceRef.current.destroy();
        hlsInstanceRef.current = null;
      }
    };
  }, [currentChannel, activeProgUrl, isAudioUnmuted]);

  useEffect(() => {
    if (pgmSourceId !== 'cam1' && pvwSourceId !== 'cam1' && pipSourceId !== 'cam1') return;
    let activeStream: MediaStream | null = null;
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: 1280, height: 720 }, audio: true })
      .then((stream) => {
        activeStream = stream;
        if (videoCam1Ref.current) {
          videoCam1Ref.current.srcObject = stream;
          videoCam1Ref.current.play().catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [pgmSourceId, pvwSourceId, pipSourceId]);

  useEffect(() => {
    let animId: number;
    const render = () => {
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
            sourcesMap: sourcesMapRef.current,
            lowerThird: showTicker ? lowerThird : { ...lowerThird, enabled: false },
            tickerText: showTicker ? tickerText : '',
            tickerOffset,
            showBugLogo,
            stationName: 'SEGUROSFLY TV',
            showSafeAreas,
            isStartupCover,
            activeTravelSlot,
          });
        }
      }
      animId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animId);
  }, [
    pgmSourceId,
    pvwSourceId,
    layoutMode,
    pipSourceId,
    lowerThird,
    tickerText,
    tickerOffset,
    showBugLogo,
    showTicker,
    showSafeAreas,
    isStartupCover,
    activeTravelSlot,
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTickerOffset((prev) => (prev > 4500 ? 0 : prev + 2.5));
    }, 16);
    return () => clearInterval(interval);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const startRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const stream = canvas.captureStream(60);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SEGUROSFLY_TV_BROADCAST_PGM_${Date.now()}.webm`;
        a.click();
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      // ignore
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden select-none flex items-center justify-center">
      <video ref={videoCam1Ref} className="hidden" preload="metadata" playsInline muted />
      <video ref={videoCam2Ref} className="hidden" preload="metadata" playsInline muted />
      <video
        ref={videoExtRef}
        className="hidden"
        preload="metadata"
        playsInline
        muted={!isAudioUnmuted}
        autoPlay
      />
      <video ref={videoMediaRef} className="hidden" preload="metadata" playsInline muted />

      <div className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] aspect-video flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className="w-full h-full object-cover cursor-none"
        />
      </div>

      {/* Barra minimalista auto-ocultable de señal limpia */}
      <div className="absolute top-3 right-3 opacity-0 hover:opacity-100 transition-opacity duration-300 flex flex-wrap items-center gap-2 bg-[#123550]/95 backdrop-blur-md p-2.5 rounded-2xl border-2 border-[#F8B133] shadow-2xl z-50">
        <div className="inline-flex items-center gap-2 px-2.5 text-[13px] text-white font-extrabold">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
          <span>Señal Limpia · PGM 1080p</span>
        </div>

        <button
          type="button"
          onClick={() => setIsAudioUnmuted(!isAudioUnmuted)}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            isAudioUnmuted
              ? 'bg-emerald-600 text-white border-emerald-400'
              : 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold'
          }`}
        >
          {isAudioUnmuted ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>{isAudioUnmuted ? 'Audio ON' : 'Activar Audio'}</span>
        </button>

        <button
          type="button"
          onClick={() => toggleAcousticAudio()}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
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
          onClick={() => setShowBugLogo(!showBugLogo)}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            showBugLogo
              ? 'bg-[#1b4a70] text-white border-[#F8B133]'
              : 'bg-[#0b2236] text-slate-200 border-[#35648c]'
          }`}
        >
          {showBugLogo ? <Eye className="w-4 h-4 text-[#F8B133]" /> : <EyeOff className="w-4 h-4" />}
          <span>Logo Mosca</span>
        </button>

        <button
          type="button"
          onClick={() => setShowTicker(!showTicker)}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            showTicker
              ? 'bg-[#1b4a70] text-white border-[#F8B133]'
              : 'bg-[#0b2236] text-slate-200 border-[#35648c]'
          }`}
        >
          {showTicker ? <Eye className="w-4 h-4 text-[#F8B133]" /> : <EyeOff className="w-4 h-4" />}
          <span>Cinta Inferior</span>
        </button>

        <button
          type="button"
          onClick={() => setShowSafeAreas(!showSafeAreas)}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            showSafeAreas
              ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold'
              : 'bg-[#0b2236] text-white border-[#35648c]'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Safe Area (90/80)</span>
        </button>

        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            className="bg-red-600 hover:bg-red-500 text-white font-extrabold text-[13px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Disc className="w-4 h-4" />
            <span>Grabar</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-[13px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 animate-pulse cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Descargar</span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleFullscreen}
          className="bg-[#0b2236] hover:bg-[#1a496d] text-white font-bold p-2 rounded-xl border border-[#35648c] cursor-pointer"
          title="Pantalla Completa"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
