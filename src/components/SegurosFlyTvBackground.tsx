import React, { useEffect, useRef, useState } from 'react';
import { computeCauchySpectralIndices } from '../services/segurosFlyCore';
import { CauchyGlassBackdropEngine } from '../utils/cauchyWebgl';

/**
 * Full-Viewport Single-Pass WebGL2 Cauchy Optical Glassmorphism Backdrop
 * Synthesizes n(lambda) = A + B / lambda^2 refraction & Fresnel caustics directly on GPU
 * with zero image assets, zero CSS blur overhead, and Weber-Fechner frame gating.
 */
export default function SegurosFlyTvBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglActive, setWebglActive] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new CauchyGlassBackdropEngine();
    if (!engine.init(canvas)) {
      setWebglActive(false);
      return;
    }

    // Índices ópticos exactos calculados por el núcleo HELIX (Fraunhofer RGB)
    const spectral = computeCauchySpectralIndices(1.458, 0.00354);
    const cauchyA = Number(spectral.nRed.toFixed(5));
    const cauchyB = 0.00354;

    let rafId = 0;
    let lastDraw = 0;
    const startMs = performance.now();

    const syncSize = () => {
      // Escala 0.45 recorta el 80% de carga de GPU en móviles y Smart TVs manteniendo nitidez óptica
      const scale = 0.45;
      const w = Math.max(320, Math.floor(window.innerWidth * scale));
      const h = Math.max(240, Math.floor(window.innerHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    syncSize();
    engine.render(0, canvas.width, canvas.height, cauchyA, cauchyB);

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      // Gating perceptual de bajo consumo (~24 FPS suaves para el fondo óptico)
      if (document.hidden || now - lastDraw < 42) return;
      lastDraw = now;
      engine.render((now - startMs) * 0.001, canvas.width, canvas.height, cauchyA, cauchyB);
    };

    rafId = requestAnimationFrame(frame);
    window.addEventListener('resize', syncSize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
      engine.dispose();
    };
  }, []);

  if (!webglActive) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: '#071624',
          backgroundImage:
            'radial-gradient(circle at 18% 15%, rgba(248, 177, 51, 0.16), transparent 45%), radial-gradient(circle at 82% 85%, rgba(35, 118, 172, 0.22), transparent 50%)',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}
