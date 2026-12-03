import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Tag, Moon, AlertTriangle, Radio, ShieldCheck } from 'lucide-react';
import { CURATED_CHANNELS } from '../data/curatedChannels';
import Hls from 'hls.js';

const SEGUROSFLYLogoUrl =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M26 6 C46 22, 68 46, 76 68 C54 58, 34 40, 22 24 C20 16, 22 10, 26 6 Z" fill="%23123550"/><path d="M20 34 C40 48, 60 66, 68 82 C48 75, 30 62, 20 48 C18 42, 18 38, 20 34 Z" fill="%23123550"/><path d="M24 58 C40 69, 54 81, 60 93 C44 88, 30 78, 24 68 Z" fill="%23123550"/><path d="M36 82 C47 89, 55 97, 56 107 C45 104, 37 97, 36 82 Z" fill="%23123550"/><path d="M22 66 C4 84, 18 98, 54 84 C88 70, 108 42, 92 30 C84 24, 72 25, 62 28" stroke="%23F8B133" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M66 21 L54 29 L67 34 Z" fill="%23F8B133"/></svg>';

export const SegurosFlyLivingOverlay: React.FC = () => {
  const [armState, setArmState] = useState<'IDLE' | 'WAVE' | 'POINT' | 'YAWN'>('IDLE');
  const [breakingNews, setBreakingNews] = useState<string | null>(null);
  const [activeChannelIndex, setActiveChannelIndex] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const currentChannel = CURATED_CHANNELS[activeChannelIndex] || CURATED_CHANNELS[0];

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const streamUrl = currentChannel.streamUrl || currentChannel.url || '';

    if (Hls.isSupported() && streamUrl.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hlsRef.current = hls;
    } else {
      const resolvedUrl = currentChannel.fallbackUrl || streamUrl;
      if (resolvedUrl) {
        video.src = resolvedUrl;
        video.play().catch(() => {});
      } else {
        video.removeAttribute('src');
        video.load();
      }
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeChannelIndex, currentChannel]);

  const triggerWave = () => {
    setArmState('WAVE');
    setTimeout(() => setArmState('IDLE'), 3000);
  };

  const triggerPoint = () => {
    setArmState('POINT');
    setTimeout(() => setArmState('IDLE'), 3000);
  };

  const triggerYawn = () => {
    setArmState('YAWN');
    setTimeout(() => setArmState('IDLE'), 4000);
  };

  const triggerBreakingNews = () => {
    setBreakingNews(
      'CYBER WEEK SEGUROSFLY: HASTA 70% OFF EN ASISTENCIA AL VIAJERO +190 PAÍSES • WHATSAPP +1 936 548 6775'
    );
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
    } catch {
      // ignore
    }
    setTimeout(() => setBreakingNews(null), 9000);
  };

  return (
    <div className="w-screen h-screen bg-[#071624] overflow-hidden relative text-white select-none">
      {/* LAYER 1: VIDEO VIEWPORT */}
      <div className="absolute inset-0 z-0">
        <video
          ref={videoRef}
          preload="metadata"
          className="w-full h-full object-cover"
          loop
          muted
          autoPlay
          playsInline
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#123550]/85 via-transparent to-[#123550]/70 pointer-events-none" />
      </div>

      {/* LAYER 2: TOP STATION BRANDING */}
      <div className="absolute top-4 left-6 right-6 z-20 pointer-events-none flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="bg-[#123550]/95 backdrop-blur-md border-2 border-[#F8B133] px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-3">
            <img
              src={SEGUROSFLYLogoUrl}
              alt="SegurosFly TV Logo"
              className="w-10 h-10 rounded-xl bg-white p-1 border border-[#F8B133] object-contain"
            />
            <div>
              <div className="text-sm font-extrabold text-white tracking-wide inline-flex items-center gap-2">
                <span>SEGUROSFLY TV</span>
                <span className="text-[13px] px-2.5 py-0.5 bg-[#F8B133] text-[#123550] rounded-xl font-extrabold">
                  ASISTENCIA 24/7
                </span>
              </div>
              <div className="text-[13px] text-slate-200 font-semibold">
                +190 Países • {currentChannel.name.substring(0, 42)}
              </div>
            </div>
          </div>

          <div className="bg-[#123550]/90 backdrop-blur-sm border border-[#35648c] px-3.5 py-1.5 rounded-xl text-[13px] text-white inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#F8B133] shrink-0" />
            <span>Respaldo Internacional Koris General Insurance &amp; Lloyd&apos;s of London</span>
          </div>
        </div>

        {/* Right Status HUD */}
        <div className="bg-[#123550]/95 backdrop-blur-md border-2 border-[#F8B133] p-3 rounded-2xl shadow-xl text-[13px] flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-slate-200 font-bold uppercase">Cobertura</span>
            <span className="text-[#F8B133] font-extrabold">+190 Países</span>
          </div>
          <div className="flex flex-col border-l border-[#2a547a] pl-4">
            <span className="text-slate-200 font-bold uppercase">WhatsApp 24/7</span>
            <span className="text-emerald-300 font-extrabold">+1 936 548 6775</span>
          </div>
          <div className="flex flex-col border-l border-[#2a547a] pl-4">
            <span className="text-slate-200 font-bold uppercase">Señal</span>
            <span className="text-white font-extrabold inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span>1080P HD</span>
            </span>
          </div>
        </div>
      </div>

      {/* LAYER 3: CORPORATE GOLD/NAVY FRAME */}
      <div className="absolute inset-0 z-10 pointer-events-none p-5">
        <div className="w-full h-full border-2 border-[#F8B133]/40 rounded-3xl relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2/5 h-1 bg-[#F8B133] rounded-full" />

          <motion.div
            className="absolute left-0 top-1/3 -translate-x-1/2"
            animate={{
              rotate:
                armState === 'WAVE'
                  ? [0, -20, 20, -20, 0]
                  : armState === 'YAWN'
                  ? [0, -10, 0]
                  : 0,
              y: [0, 6, -6, 0],
            }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            <svg width="64" height="200" viewBox="0 0 64 200" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M12 20 C 54 80, 54 120, 12 180"
                stroke="#F8B133"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <circle cx="12" cy="20" r="8" fill="#F8B133" />
              <circle cx="12" cy="180" r="8" fill="#FFFFFF" />
            </svg>
          </motion.div>

          <motion.div
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2"
            animate={{
              rotate: armState === 'POINT' ? [0, -35, -35, 0] : 0,
              y: [0, -6, 6, 0],
            }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            <svg
              width="64"
              height="200"
              viewBox="0 0 64 200"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              style={{ transform: 'scaleX(-1)' }}
            >
              <path
                d="M12 20 C 54 80, 54 120, 12 180"
                stroke="#F8B133"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <circle cx="12" cy="20" r="8" fill="#F8B133" />
              <circle cx="12" cy="180" r="8" fill="#FFFFFF" />
            </svg>
          </motion.div>
        </div>
      </div>

      {/* LAYER 4: TICKER */}
      <div className="absolute bottom-6 left-8 right-8 z-20 pointer-events-none flex flex-col gap-3">
        <AnimatePresence>
          {breakingNews && (
            <motion.div
              initial={{ x: -60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -60, opacity: 0 }}
              className="self-start bg-[#F8B133] border-l-8 border-white text-[#123550] font-extrabold text-lg px-6 py-3 rounded-r-2xl shadow-xl inline-flex items-center gap-3 uppercase tracking-wide"
            >
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <span>{breakingNews}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="w-full bg-[#123550]/95 backdrop-blur-lg border-2 border-[#F8B133] rounded-2xl overflow-hidden shadow-2xl flex relative">
          <div className="bg-[#F8B133] text-[#123550] px-6 py-3.5 inline-flex items-center font-extrabold text-base sm:text-lg tracking-wide uppercase shrink-0 gap-2">
            <Radio className="w-5 h-5 animate-pulse" />
            <span>SEGUROSFLY TV</span>
          </div>

          <div className="flex-1 overflow-hidden relative flex items-center py-3">
            <div className="animate-marquee whitespace-nowrap text-base sm:text-lg font-bold tracking-wide flex gap-16 text-white px-4">
              <span>
                ASISTENCIA MÉDICA INTERNACIONAL 24/7 EN MÁS DE 190 PAÍSES • COTIZA EN SEGUROSFLY.COM
              </span>
              <span>
                PLAN SMART DESDE USD $0.99/DÍA • PLAN PLUS SCHENGEN USD 100K • PLAN MAX USD 200K
              </span>
              <span>
                CONECTIVIDAD eSIM INMEDIATA Y SALAS VIP PRIORITY PASS ANTE DEMORAS DE VUELO
              </span>
              <span>ATENCIÓN DIRECTA EN ESPAÑOL POR WHATSAPP +1 936 548 6775</span>
            </div>
          </div>
        </div>
      </div>

      {/* OVERLAY QUICK CONTROLS */}
      <div className="absolute top-4 right-4 z-50 flex flex-col gap-2 opacity-10 hover:opacity-100 transition-opacity duration-300 pointer-events-auto">
        <div className="bg-[#123550] backdrop-blur-md border-2 border-[#F8B133] p-4 rounded-2xl shadow-2xl flex flex-col gap-3 w-72 text-[13px]">
          <div className="text-[#F8B133] uppercase font-extrabold border-b border-[#2a547a] pb-2 flex items-center justify-between">
            <span>Control Overlay TV</span>
            <span className="px-2 py-0.5 bg-[#0b2236] text-white rounded-lg">1080p</span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-white font-bold">Señal SegurosFly Activa:</label>
            <select
              value={activeChannelIndex}
              onChange={(e) => setActiveChannelIndex(Number(e.target.value))}
              className="bg-white border border-slate-300 text-[#123550] font-bold px-3 py-2 rounded-xl text-[13px] outline-none"
            >
              {CURATED_CHANNELS.map((ch, idx) => (
                <option key={ch.id} value={idx}>
                  {ch.name.substring(0, 32)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-1">
            <button
              type="button"
              onClick={triggerWave}
              className="bg-[#0b2236] hover:bg-[#1a496d] border border-[#35648c] px-2.5 py-2 rounded-xl inline-flex items-center justify-center gap-1.5 text-white font-bold cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#F8B133]" />
              <span>Saludo</span>
            </button>
            <button
              type="button"
              onClick={triggerPoint}
              className="bg-[#0b2236] hover:bg-[#1a496d] border border-[#35648c] px-2.5 py-2 rounded-xl inline-flex items-center justify-center gap-1.5 text-white font-bold cursor-pointer"
            >
              <Tag className="w-4 h-4 text-[#F8B133]" />
              <span>Destacar</span>
            </button>
            <button
              type="button"
              onClick={triggerYawn}
              className="bg-[#0b2236] hover:bg-[#1a496d] border border-[#35648c] px-2.5 py-2 rounded-xl inline-flex items-center justify-center gap-1.5 text-white font-bold cursor-pointer"
            >
              <Moon className="w-4 h-4 text-[#F8B133]" />
              <span>Reposo</span>
            </button>
            <button
              type="button"
              onClick={triggerBreakingNews}
              className="bg-[#F8B133] hover:bg-[#ffc352] px-2.5 py-2 rounded-xl inline-flex items-center justify-center gap-1.5 text-[#123550] font-extrabold cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Promo Alerta</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SegurosFlyLivingOverlay;
