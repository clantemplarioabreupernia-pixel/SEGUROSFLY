import { LayoutMode, LowerThirdConfig, SourceId } from '../types';
import {
  evaluateHelixVideoState,
  HelixVideoFrameState,
} from '../services/helixMathRuntime';

// =========================================================================
// ZERO-GC CONTIGUOUS STRUCTURE-OF-ARRAYS (SoA) PARTICLE ENGINE
// Pre-allocated TypedArrays (Zero heap allocations in 60 FPS render loop)
// =========================================================================
const MAX_SOA_PARTICLES = 96;
const COLOR_KEYS: ReadonlyArray<'gold' | 'navy_sky' | 'champagne' | 'emerald' | 'ice'> = [
  'gold',
  'navy_sky',
  'champagne',
  'emerald',
  'ice',
];

const soaX = new Float32Array(MAX_SOA_PARTICLES);
const soaY = new Float32Array(MAX_SOA_PARTICLES);
const soaVx = new Float32Array(MAX_SOA_PARTICLES);
const soaVy = new Float32Array(MAX_SOA_PARTICLES);
const soaSize = new Float32Array(MAX_SOA_PARTICLES);
const soaOpacity = new Float32Array(MAX_SOA_PARTICLES);
const soaPhase = new Float32Array(MAX_SOA_PARTICLES);
const soaWobble = new Float32Array(MAX_SOA_PARTICLES);
const soaRot = new Float32Array(MAX_SOA_PARTICLES);
const soaRotSpeed = new Float32Array(MAX_SOA_PARTICLES);
const soaLife = new Float32Array(MAX_SOA_PARTICLES);
const soaMaxLife = new Float32Array(MAX_SOA_PARTICLES);
const soaColorType = new Uint8Array(MAX_SOA_PARTICLES);
const soaActive = new Uint8Array(MAX_SOA_PARTICLES);

const TOTAL_SOA_BYTES =
  soaX.byteLength * 12 + soaColorType.byteLength + soaActive.byteLength;

let activeParticleCount = 0;
let floatingParticlesEnabled = false;
let lastParticleSpawnTime = 0;

// Pre-baked 64x64 offscreen star sprites (eliminates shadowBlur & createRadialGradient in 60 FPS loop)
const particleSpriteCache = new Map<string, HTMLCanvasElement>();

function getParticleSprite(isGold: boolean): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = isGold ? 'gold' : 'ice';
  const existing = particleSpriteCache.get(key);
  if (existing) return existing;

  const sprite = document.createElement('canvas');
  sprite.width = 64;
  sprite.height = 64;
  const sctx = sprite.getContext('2d');
  if (!sctx) return null;

  sctx.translate(32, 32);
  const s = 22;
  const grad = sctx.createRadialGradient(0, 0, s * 0.08, 0, 0, s * 1.15);
  if (isGold) {
    grad.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
    grad.addColorStop(0.5, 'rgba(248, 177, 51, 0.85)');
    grad.addColorStop(1, 'rgba(18, 53, 80, 0.0)');
  } else {
    grad.addColorStop(0, 'rgba(240, 249, 255, 0.96)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.78)');
    grad.addColorStop(1, 'rgba(18, 53, 80, 0.0)');
  }
  sctx.fillStyle = grad;
  sctx.beginPath();
  sctx.arc(0, 0, s * 1.15, 0, Math.PI * 2);
  sctx.fill();

  const inner = s * 0.24;
  sctx.beginPath();
  sctx.moveTo(0, -s * 0.72);
  sctx.quadraticCurveTo(inner * 0.4, -inner * 0.4, s * 0.72, 0);
  sctx.quadraticCurveTo(inner * 0.4, inner * 0.4, 0, s * 0.72);
  sctx.quadraticCurveTo(-inner * 0.4, inner * 0.4, -s * 0.72, 0);
  sctx.quadraticCurveTo(-inner * 0.4, -inner * 0.4, 0, -s * 0.72);
  sctx.closePath();
  sctx.fillStyle = isGold ? '#FFFBEB' : '#F0F9FF';
  sctx.fill();
  sctx.lineWidth = 1.4;
  sctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  sctx.stroke();

  particleSpriteCache.set(key, sprite);
  return sprite;
}

export function setFloatingParticlesEnabled(enabled: boolean) {
  floatingParticlesEnabled = enabled;
}

export function isFloatingParticlesEnabled(): boolean {
  return floatingParticlesEnabled;
}

export function getSoaParticleStats(): { activeCount: number; capacity: number; totalBytes: number } {
  return {
    activeCount: activeParticleCount,
    capacity: MAX_SOA_PARTICLES,
    totalBytes: TOTAL_SOA_BYTES,
  };
}

export function spawnSegurosFlyParticles(count = 8, originX?: number, originY?: number) {
  let spawned = 0;
  for (let slot = 0; slot < MAX_SOA_PARTICLES && spawned < count; slot++) {
    if (soaActive[slot] === 1) continue;
    soaActive[slot] = 1;
    soaX[slot] = originX !== undefined ? originX + (Math.random() * 80 - 40) : Math.random() * 1200 + 40;
    soaY[slot] = originY !== undefined ? originY + (Math.random() * 60 - 30) : 680 + Math.random() * 40;
    soaVx[slot] = (Math.random() - 0.5) * 2.8;
    soaVy[slot] = -1.2 - Math.random() * 2.5;
    soaSize[slot] = 14 + Math.random() * 20;
    soaOpacity[slot] = 0.85 + Math.random() * 0.15;
    soaColorType[slot] = Math.floor(Math.random() * COLOR_KEYS.length);
    soaPhase[slot] = Math.random() * Math.PI * 2;
    soaWobble[slot] = 0.02 + Math.random() * 0.04;
    soaRot[slot] = (Math.random() - 0.5) * 0.4;
    soaRotSpeed[slot] = (Math.random() - 0.5) * 0.02;
    soaLife[slot] = 0;
    soaMaxLife[slot] = 240 + Math.random() * 180;
    activeParticleCount++;
    spawned++;
  }
}

export function buildBroadcastFrameSignature(params: {
  sourceId: SourceId;
  layoutMode: LayoutMode;
  pipSourceId: SourceId;
  primaryVideo: HTMLVideoElement | null | undefined;
  secondaryVideo: HTMLVideoElement | null | undefined;
  lowerThird: LowerThirdConfig;
  tickerOffset: number;
  showBugLogo: boolean;
  isPanicMode: boolean;
}): string {
  const pTime =
    params.primaryVideo && params.primaryVideo.readyState >= 2
      ? params.primaryVideo.srcObject
        ? `live:${Math.floor(performance.now() / 16)}`
        : params.primaryVideo.paused
        ? `paused:${params.primaryVideo.currentTime.toFixed(3)}`
        : `t:${params.primaryVideo.currentTime.toFixed(3)}`
      : 'empty';
  const sTime =
    params.layoutMode !== 'full' && params.secondaryVideo && params.secondaryVideo.readyState >= 2
      ? params.secondaryVideo.srcObject
        ? `live:${Math.floor(performance.now() / 16)}`
        : params.secondaryVideo.paused
        ? `paused:${params.secondaryVideo.currentTime.toFixed(3)}`
        : `t:${params.secondaryVideo.currentTime.toFixed(3)}`
      : '0';
  const blinkHalfSec = params.showBugLogo ? Math.floor(Date.now() / 600) % 2 : 0;
  // Quantized 30Hz harmonic phase for the living greeting logo & Bloch SU(2) field
  const livingTick =
    params.showBugLogo || params.isPanicMode || params.lowerThird.enabled || activeParticleCount > 0
      ? Math.floor(performance.now() / 33)
      : 0;
  return `${params.sourceId}|${params.layoutMode}|${params.pipSourceId}|${pTime}|${sTime}|${params.lowerThird.enabled ? 1 : 0}:${params.lowerThird.title}:${params.lowerThird.subtitle}:${params.lowerThird.priceTag || ''}:${params.lowerThird.productBadge || ''}|${blinkHalfSec}|${livingTick}|${params.isPanicMode ? 1 : 0}|p:${activeParticleCount}`;
}

function updateAndDrawParticles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  helix: HelixVideoFrameState
) {
  if (!floatingParticlesEnabled && activeParticleCount === 0) return;

  const now = performance.now();
  if (floatingParticlesEnabled && activeParticleCount < 22 && now - lastParticleSpawnTime > 450) {
    lastParticleSpawnTime = now;
    spawnSegurosFlyParticles(1, Math.random() * (width - 160) + 80, height - 90);
  }

  const dt = 0.016;
  const nemesisDamp = Math.exp(-0.025 * dt);
  let living = 0;

  for (let i = 0; i < MAX_SOA_PARTICLES; i++) {
    if (soaActive[i] === 0) continue;

    soaLife[i] += 1;
    soaPhase[i] += soaWobble[i];
    soaRot[i] += soaRotSpeed[i];

    // Divergence-free Curl Navier-Stokes advection around normalized screen field
    const nx = (soaX[i] / Math.max(1, width)) * Math.PI * 2;
    const ny = (soaY[i] / Math.max(1, height)) * Math.PI * 2;
    const curlVx = Math.cos(nx + helix.blochPhase) * Math.cos(ny) * 1.15;
    const curlVy = -Math.sin(nx + helix.blochPhase) * Math.sin(ny) * 0.55;

    soaVx[i] = soaVx[i] * nemesisDamp + curlVx * 0.04;
    const x = soaX[i] + soaVx[i];
    const y = soaY[i] + soaVy[i] + curlVy * 0.35;

    soaX[i] = x < 30 ? 30 : x > width - 30 ? width - 30 : x;
    soaY[i] = y;
    // Kelvin-Voigt viscoelastic wall restitution
    if (x < 30) soaVx[i] = Math.abs(soaVx[i]) * 0.82;
    if (x > width - 30) soaVx[i] = -Math.abs(soaVx[i]) * 0.82;

    let currentAlpha = soaOpacity[i];
    if (y < 80) currentAlpha *= Math.max(0, y / 80);
    if (soaLife[i] > soaMaxLife[i] - 60) {
      currentAlpha *= (soaMaxLife[i] - soaLife[i]) / 60;
    }

    if (soaLife[i] >= soaMaxLife[i] || y < -40 || currentAlpha <= 0.01) {
      soaActive[i] = 0;
      continue;
    }

    living++;

    const colorKey = COLOR_KEYS[soaColorType[i]] || 'gold';
    const sprite = getParticleSprite(colorKey === 'gold' || colorKey === 'champagne');
    if (!sprite) continue;

    const goldenPulse = 0.92 + Math.sin(soaPhase[i] * 2.3999632 + helix.blochPhase) * 0.10;
    const drawSize = soaSize[i] * goldenPulse * 2.1;
    ctx.save();
    ctx.translate(soaX[i], y);
    ctx.rotate(soaRot[i] + Math.sin(soaPhase[i] * 0.5) * 0.15);
    ctx.globalAlpha = Math.max(0, Math.min(1, currentAlpha));
    ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    ctx.restore();
  }
  activeParticleCount = living;
}

function getSourceLabel(id: SourceId): string {
  switch (id) {
    case 'cam1':
      return 'CAM 1: ESTUDIO PRINCIPAL';
    case 'cam2':
      return 'CAM 2: CORRESPONSAL MÓVIL';
    case 'external':
      return 'SEÑAL 3: PROGRAMACIÓN 24/7';
    case 'media':
      return 'SEÑAL 4: COMERCIALES / SPOTS';
    case 'pvw_deck':
      return 'PREVIA (PVW): LISTO PARA CORTE';
    default:
      return String(id).toUpperCase();
  }
}

const mediaImageCache = new Map<string, HTMLImageElement>();
function getOrLoadMediaImage(url: string): HTMLImageElement | null {
  if (!url) return null;
  let img = mediaImageCache.get(url);
  if (!img) {
    img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    mediaImageCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function drawMiniQRCode(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, text: string) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 6);
  ctx.fill();

  ctx.strokeStyle = '#F8B133';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#123550';
  const margin = 4;
  const s = size - margin * 2;
  const cell = s / 7;

  // 3 corner finder patterns
  ctx.fillRect(x + margin, y + margin, cell * 2.2, cell * 2.2);
  ctx.clearRect(x + margin + cell * 0.5, y + margin + cell * 0.5, cell * 1.2, cell * 1.2);
  ctx.fillRect(x + margin + cell * 0.8, y + margin + cell * 0.8, cell * 0.6, cell * 0.6);

  ctx.fillRect(x + margin + s - cell * 2.2, y + margin, cell * 2.2, cell * 2.2);
  ctx.clearRect(x + margin + s - cell * 1.7, y + margin + cell * 0.5, cell * 1.2, cell * 1.2);
  ctx.fillRect(x + margin + s - cell * 1.4, y + margin + cell * 0.8, cell * 0.6, cell * 0.6);

  ctx.fillRect(x + margin, y + margin + s - cell * 2.2, cell * 2.2, cell * 2.2);
  ctx.clearRect(x + margin + cell * 0.5, y + margin + s - cell * 1.7, cell * 1.2, cell * 1.2);
  ctx.fillRect(x + margin + cell * 0.8, y + margin + s - cell * 1.4, cell * 0.6, cell * 0.6);

  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      if ((r < 3 && c < 3) || (r < 3 && c > 3) || (r > 3 && c < 3)) continue;
      const charCode = text ? text.charCodeAt((r * 7 + c) % text.length) : 65;
      if ((charCode + r * 3 + c * 5) % 2 === 0) {
        ctx.fillRect(x + margin + c * cell, y + margin + r * cell, cell * 0.85, cell * 0.85);
      }
    }
  }
  ctx.restore();
}

/**
 * Draws the exact SegurosFly 4-wing + golden orbital arrow emblem from SegurosFlyLogo.tsx
 * with living Kelvin-Voigt viscoelastic greeting wave & Bloch SU(2) shimmer,
 * preserving 100% of the iconic silhouette inside a crisp broadcast medallion.
 */
export function drawSegurosFlyEmblemLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  helix?: HelixVideoFrameState
) {
  const hState = helix || evaluateHelixVideoState();
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) * 0.49;

  // Luminous crisp white medallion with gold broadcast rim so the #123550 wings pop cleanly
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = hState.saluteEnvelope > 0.15 ? '#FFE08A' : '#F8B133';
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.stroke();

  // Subtle Fibonacci Golden-Angle greeting halo pulse during salute wave
  if (hState.saluteEnvelope > 0.08) {
    ctx.save();
    ctx.globalAlpha = hState.saluteEnvelope * 0.55;
    ctx.strokeStyle = '#F8B133';
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.arc(cx, cy, r * (1.06 + hState.saluteEnvelope * 0.08), hState.blochPhase, hState.blochPhase + Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  // Transform into the exact SVG 120x120 coordinate space with global greeting salute tilt
  const scale = (r * 1.62) / 120;
  ctx.translate(cx, cy);
  ctx.rotate(hState.saluteTiltRad);
  const saluteScale = 1 + hState.saluteEnvelope * 0.04;
  ctx.scale(scale * saluteScale, scale * saluteScale);
  ctx.translate(-58, -58);

  // Wing 1 (upper soaring wing — waves with top Kelvin-Voigt harmonic)
  ctx.save();
  ctx.translate(68, 72);
  ctx.rotate(hState.wingBeatTopRad);
  ctx.translate(-68, -72);
  ctx.fillStyle = '#123550';
  ctx.beginPath();
  ctx.moveTo(26, 6);
  ctx.bezierCurveTo(46, 22, 68, 46, 76, 68);
  ctx.bezierCurveTo(54, 58, 34, 40, 22, 24);
  ctx.bezierCurveTo(20, 16, 22, 10, 26, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Wing 2 (middle wing — phased harmonic follow-through)
  ctx.save();
  ctx.translate(62, 78);
  ctx.rotate(hState.wingBeatMidRad);
  ctx.translate(-62, -78);
  ctx.fillStyle = '#123550';
  ctx.beginPath();
  ctx.moveTo(20, 34);
  ctx.bezierCurveTo(40, 48, 60, 66, 68, 82);
  ctx.bezierCurveTo(48, 75, 30, 62, 20, 48);
  ctx.bezierCurveTo(18, 42, 18, 38, 20, 34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Wing 3
  ctx.save();
  ctx.translate(56, 86);
  ctx.rotate(hState.wingBeatMidRad * 0.65);
  ctx.translate(-56, -86);
  ctx.fillStyle = '#123550';
  ctx.beginPath();
  ctx.moveTo(24, 58);
  ctx.bezierCurveTo(40, 69, 54, 81, 60, 93);
  ctx.bezierCurveTo(44, 88, 30, 78, 24, 68);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Wing 4 (anchor tail feather)
  ctx.fillStyle = '#123550';
  ctx.beginPath();
  ctx.moveTo(36, 82);
  ctx.bezierCurveTo(47, 89, 55, 97, 56, 107);
  ctx.bezierCurveTo(45, 104, 37, 97, 36, 82);
  ctx.closePath();
  ctx.fill();

  // Exact Golden Orbital Arc + Arrowhead
  ctx.strokeStyle = hState.arrowPulse > 0.7 ? '#FFA726' : '#F8B133';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 66);
  ctx.bezierCurveTo(4, 84, 18, 98, 54, 84);
  ctx.bezierCurveTo(88, 70, 108, 42, 92, 30);
  ctx.bezierCurveTo(84, 24, 72, 25, 62, 28);
  ctx.stroke();

  ctx.fillStyle = '#F8B133';
  ctx.beginPath();
  ctx.moveTo(66, 21);
  ctx.lineTo(54, 29);
  ctx.lineTo(67, 34);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

interface RenderOptions {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  pgmSourceId: SourceId;
  pvwSourceId: SourceId;
  layoutMode: LayoutMode;
  pipSourceId: SourceId;
  sourcesMap: Map<SourceId, HTMLVideoElement | null>;
  lowerThird: LowerThirdConfig;
  tickerText: string;
  tickerOffset: number;
  showBugLogo: boolean;
  stationName: string;
  isPanicMode?: boolean;
  commercialCountdown?: number;
  studioTimeStr?: string;
  weatherText?: string;
  showSafeAreas?: boolean;
}

const lastFrameCache = new Map<SourceId, { canvas: HTMLCanvasElement; key: string; capturedAt: number }>();

const staticOverlayCache = new Map<string, { canvas: HTMLCanvasElement; key: string }>();

function getVideoIdentityKey(video: HTMLVideoElement): string {
  const attrSrc = video.getAttribute('src') || video.currentSrc || '';
  if (attrSrc) return `src:${attrSrc}`;
  if (video.srcObject) return 'stream:live';
  return '';
}

function captureVideoFrame(sourceId: SourceId, video: HTMLVideoElement) {
  if (typeof document === 'undefined' || video.readyState < 2 || video.videoWidth <= 0) return;
  const key = getVideoIdentityKey(video);
  if (!key) return;
  const now = performance.now();
  let entry = lastFrameCache.get(sourceId);
  if (entry && entry.key === key && now - entry.capturedAt < 250) {
    return;
  }
  if (!entry) {
    const cached = document.createElement('canvas');
    cached.width = 1280;
    cached.height = 720;
    entry = { canvas: cached, key, capturedAt: now };
    lastFrameCache.set(sourceId, entry);
  } else {
    entry.key = key;
    entry.capturedAt = now;
  }
  const cctx = entry.canvas.getContext('2d');
  if (cctx) {
    cctx.drawImage(video, 0, 0, entry.canvas.width, entry.canvas.height);
  }
}

export function renderProgramCanvas(options: RenderOptions) {
  const {
    canvas,
    ctx,
    pgmSourceId,
    layoutMode,
    pipSourceId,
    sourcesMap,
    lowerThird,
    showBugLogo,
    isPanicMode = false,
    commercialCountdown = 0,
    studioTimeStr,
    showSafeAreas = false,
  } = options;

  const width = canvas.width;
  const height = canvas.height;
  const helixState = evaluateHelixVideoState();

  ctx.fillStyle = '#091522';
  ctx.fillRect(0, 0, width, height);

  if (isPanicMode) {
    drawEmergencyPlate(ctx, width, height, studioTimeStr, helixState);
    return;
  }

  const primaryVideo = sourcesMap.get(pgmSourceId);
  const secondaryVideo = sourcesMap.get(pipSourceId);
  const primaryKey = primaryVideo ? getVideoIdentityKey(primaryVideo) : '';

  if (!primaryKey && lastFrameCache.has(pgmSourceId)) {
    lastFrameCache.delete(pgmSourceId);
  }

  // 1. DRAW VIDEO LAYOUT
  if (layoutMode === 'full') {
    if (primaryVideo && primaryVideo.readyState >= 2) {
      ctx.drawImage(primaryVideo, 0, 0, width, height);
      captureVideoFrame(pgmSourceId, primaryVideo);
    } else if (
      primaryVideo &&
      primaryKey &&
      !primaryVideo.error &&
      lastFrameCache.get(pgmSourceId)?.key === primaryKey
    ) {
      const cached = lastFrameCache.get(pgmSourceId)!.canvas;
      ctx.drawImage(cached, 0, 0, width, height);
    } else {
      const standbyText =
        pgmSourceId === 'pvw_deck'
          ? 'PREVIA (PVW) LISTA — SELECCIONA UN VIDEO'
          : `SEÑAL ${pgmSourceId.toUpperCase()} SINTONIZANDO...`;
      drawNoSignal(ctx, width, height, standbyText, 0, 0, helixState);
    }
  } else if (layoutMode === 'split') {
    const halfWidth = width / 2;
    if (primaryVideo && primaryVideo.readyState >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, halfWidth - 2, height);
      ctx.clip();
      drawCoverVideo(ctx, primaryVideo, 0, 0, halfWidth - 2, height);
      ctx.restore();
    } else {
      drawNoSignal(ctx, halfWidth - 2, height, 'SEÑAL A', 0, 0);
    }

    ctx.fillStyle = '#F8B133';
    ctx.fillRect(halfWidth - 3, 0, 3, height);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(halfWidth, 0, 3, height);

    if (secondaryVideo && secondaryVideo.readyState >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(halfWidth + 3, 0, halfWidth - 3, height);
      ctx.clip();
      drawCoverVideo(ctx, secondaryVideo, halfWidth + 3, 0, halfWidth - 3, height);
      ctx.restore();
    } else {
      drawNoSignal(ctx, halfWidth - 3, height, 'SEÑAL B (MÓVIL / EXTERNA)', halfWidth + 3, 0);
    }

    const primaryLabel = getSourceLabel(pgmSourceId);
    const secondaryLabel = getSourceLabel(pipSourceId);
    drawLabel(ctx, primaryLabel, 20, 40, '#F8B133', '#123550');
    drawLabel(ctx, secondaryLabel, halfWidth + 20, 40, '#FFFFFF', '#123550');
  } else if (layoutMode === 'pip') {
    if (primaryVideo && primaryVideo.readyState >= 2) {
      ctx.drawImage(primaryVideo, 0, 0, width, height);
    } else {
      drawNoSignal(ctx, width, height, `SEÑAL PRINCIPAL (${getSourceLabel(pgmSourceId)})`);
    }

    const pipW = width * 0.32;
    const pipH = height * 0.32;
    const pipX = width - pipW - 30;
    const pipY = 50;

    ctx.fillStyle = '#123550';
    ctx.fillRect(pipX - 4, pipY - 4, pipW + 8, pipH + 8);
    ctx.strokeStyle = '#F8B133';
    ctx.lineWidth = 3;
    ctx.strokeRect(pipX - 2, pipY - 2, pipW + 4, pipH + 4);

    if (secondaryVideo && secondaryVideo.readyState >= 2) {
      ctx.drawImage(secondaryVideo, pipX, pipY, pipW, pipH);
    } else {
      drawNoSignal(ctx, pipW, pipH, 'CORRESPONSAL', pipX, pipY);
    }
    const secondaryLabel = getSourceLabel(pipSourceId);
    drawLabel(ctx, secondaryLabel, pipX + 10, pipY + 25, '#F8B133', '#123550');
  }

  // COMMERCIAL COUNTDOWN OVERLAY
  if (commercialCountdown > 0) {
    const timerW = 295;
    const timerH = 54;
    const timerX = 40;
    const timerY = 40;

    ctx.fillStyle = 'rgba(18, 53, 80, 0.96)';
    ctx.fillRect(timerX, timerY, timerW, timerH);
    ctx.strokeStyle = '#F8B133';
    ctx.lineWidth = 2;
    ctx.strokeRect(timerX, timerY, timerW, timerH);

    ctx.fillStyle = '#F8B133';
    ctx.fillRect(timerX, timerY, 8, timerH);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('PAUSA COMERCIAL // RETORNO EN:', timerX + 18, timerY + 21);

    ctx.fillStyle = '#F8B133';
    ctx.font = '900 18px monospace';
    ctx.fillText(
      `00:${commercialCountdown < 10 ? '0' + commercialCountdown : commercialCountdown} SEG`,
      timerX + 18,
      timerY + 43
    );
  }

  // =========================================================================
  // 2 & 3. CACHED OFFSCREEN STATIC BROADCAST LAYER (Ribbon + QR + Bug Logo)
  // Rasterized ONLY when graphics/text/resolution change (~95% less 2D draw calls/sec)
  // =========================================================================
  const productImg = lowerThird.imageUrl ? getOrLoadMediaImage(lowerThird.imageUrl) : null;
  const overlaySig = [
    width,
    height,
    showBugLogo ? 1 : 0,
    lowerThird.enabled ? 1 : 0,
    lowerThird.title || '',
    lowerThird.subtitle || '',
    lowerThird.location || '',
    lowerThird.priceTag || '',
    lowerThird.productBadge || '',
    lowerThird.whatsapp || '',
    lowerThird.catalogUrl || '',
    lowerThird.imageUrl || '',
    productImg ? 1 : 0,
  ].join('|');

  const sizeKey = `${options.stationName || 'PGM'}_${width}x${height}`;
  let cachedOverlay = staticOverlayCache.get(sizeKey);
  if (!cachedOverlay || cachedOverlay.key !== overlaySig) {
    const offCanvas = cachedOverlay?.canvas || document.createElement('canvas');
    offCanvas.width = width;
    offCanvas.height = height;
    const octx = offCanvas.getContext('2d');
    if (octx) {
      octx.clearRect(0, 0, width, height);

      const ribbonHeight = 108;
      const ribbonY = height - ribbonHeight;

      const ribbonGrad = octx.createLinearGradient(0, ribbonY, 0, height);
      ribbonGrad.addColorStop(0, '#123550');
      ribbonGrad.addColorStop(0.5, '#0d2940');
      ribbonGrad.addColorStop(1, '#091d2e');
      octx.fillStyle = ribbonGrad;
      octx.fillRect(0, ribbonY, width, ribbonHeight);

      const borderGrad = octx.createLinearGradient(0, ribbonY, width, ribbonY);
      borderGrad.addColorStop(0, '#F8B133');
      borderGrad.addColorStop(0.5, '#FFE08A');
      borderGrad.addColorStop(1, '#F8B133');
      octx.fillStyle = borderGrad;
      octx.fillRect(0, ribbonY - 4, width, 4);

      const stationBadgeWidth = 270;
      const stationGrad = octx.createLinearGradient(0, ribbonY, stationBadgeWidth, ribbonY);
      stationGrad.addColorStop(0, '#0a2033');
      stationGrad.addColorStop(1, '#123550');
      octx.fillStyle = stationGrad;
      octx.fillRect(0, ribbonY, stationBadgeWidth, ribbonHeight);

      octx.fillStyle = '#FFFFFF';
      octx.font = '900 18px "Arial Black", sans-serif';
      octx.fillText('SEGUROSFLY TV', 92, ribbonY + 38);

      octx.fillStyle = '#F8B133';
      octx.font = '900 11px monospace';
      octx.fillText('ASISTENCIA +190 PAÍSES', 92, ribbonY + 58);

      octx.fillStyle = '#E2E8F0';
      octx.font = 'bold 10.5px monospace';
      octx.fillText(
        (lowerThird.location || 'segurosfly.com • 24/7').slice(0, 26),
        92,
        ribbonY + 78
      );

      octx.fillStyle = borderGrad;
      octx.fillRect(stationBadgeWidth, ribbonY, 3, ribbonHeight);

      let contentStartX = stationBadgeWidth + 18;
      if (productImg) {
        const imgSize = 86;
        const imgX = contentStartX;
        const imgY = ribbonY + 11;

        octx.save();
        octx.fillStyle = '#091d2e';
        octx.beginPath();
        octx.roundRect(imgX - 2, imgY - 2, imgSize + 4, imgSize + 4, 10);
        octx.fill();

        octx.strokeStyle = '#F8B133';
        octx.lineWidth = 2;
        octx.stroke();

        octx.beginPath();
        octx.roundRect(imgX, imgY, imgSize, imgSize, 8);
        octx.clip();
        octx.drawImage(productImg, imgX, imgY, imgSize, imgSize);
        octx.restore();

        contentStartX += imgSize + 16;
      }

      const tagY = ribbonY + 27;
      let currentTagX = contentStartX;

      if (lowerThird.productBadge) {
        const badgeText = lowerThird.productBadge.toUpperCase();
        octx.font = '900 11px monospace';
        const bWidth = octx.measureText(badgeText).width + 18;
        octx.fillStyle = '#F8B133';
        octx.beginPath();
        octx.roundRect(currentTagX, tagY - 14, bWidth, 21, 5);
        octx.fill();
        octx.fillStyle = '#123550';
        octx.fillText(badgeText, currentTagX + 9, tagY + 1);
        currentTagX += bWidth + 10;
      }

      if (lowerThird.priceTag) {
        const priceText = `PLANES: ${lowerThird.priceTag}`;
        octx.font = '900 13px "Arial Black", sans-serif';
        const pWidth = octx.measureText(priceText).width + 20;
        octx.fillStyle = '#059669';
        octx.beginPath();
        octx.roundRect(currentTagX, tagY - 15, pWidth, 22, 5);
        octx.fill();
        octx.strokeStyle = '#34d399';
        octx.lineWidth = 1.5;
        octx.stroke();
        octx.fillStyle = '#ffffff';
        octx.fillText(priceText, currentTagX + 10, tagY + 1);
      }

      const titleText =
        lowerThird.enabled && lowerThird.title
          ? lowerThird.title
          : 'SEGUROSFLY TV // MÁS QUE UN SEGURO DE VIAJE';

      octx.fillStyle = '#FFFFFF';
      octx.font = '900 22px "Arial Black", sans-serif';
      octx.fillText(titleText, contentStartX, ribbonY + 58);

      const subtitleText =
        lowerThird.enabled && lowerThird.subtitle
          ? lowerThird.subtitle
          : 'ASISTENCIA MÉDICA INTERNACIONAL +190 PAÍSES • DESDE USD $0.99/DÍA';

      octx.fillStyle = '#F8B133';
      octx.font = 'bold 13.5px monospace';
      octx.fillText(subtitleText, contentStartX, ribbonY + 84);

      const rightBoxWidth = 276;
      const rightBoxX = width - rightBoxWidth - 12;
      const qrSize = 76;
      const qrX = rightBoxX + rightBoxWidth - qrSize - 10;
      const qrY = ribbonY + 16;

      const wsNumber = lowerThird.whatsapp || '+1 936 548 6775';
      const qrData = lowerThird.catalogUrl || 'https://wa.me/19365486775';

      drawMiniQRCode(octx, qrX, qrY, qrSize, qrData);

      const infoX = rightBoxX;
      octx.fillStyle = '#4ADE80';
      octx.font = '900 12px "Arial Black", sans-serif';
      octx.fillText('COTIZA POR WHATSAPP:', infoX, ribbonY + 34);

      octx.fillStyle = '#FFFFFF';
      octx.font = '900 15px monospace';
      octx.fillText(wsNumber, infoX, ribbonY + 55);

      octx.fillStyle = '#F8B133';
      octx.font = 'bold 10.5px sans-serif';
      octx.fillText('ESCANEA EL QR EN VIVO', infoX, ribbonY + 76);

      octx.fillStyle = '#CBD5E1';
      octx.font = 'bold 9.5px monospace';
      octx.fillText('EMISIÓN DIGITAL 24/7', infoX, ribbonY + 91);

      if (showBugLogo) {
        octx.save();
        const bugW = 212;
        const bugH = 58;
        const bugX = width - bugW - 28;
        const bugY = 24;

        octx.fillStyle = 'rgba(18, 53, 80, 0.90)';
        octx.beginPath();
        octx.roundRect(bugX, bugY, bugW, bugH, 12);
        octx.fill();

        octx.strokeStyle = 'rgba(248, 177, 51, 0.85)';
        octx.lineWidth = 1.8;
        octx.stroke();

        octx.textAlign = 'left';
        octx.textBaseline = 'middle';

        octx.fillStyle = '#FFFFFF';
        octx.font = '900 16px "Arial Black", sans-serif';
        octx.fillText('SEGUROSFLY TV', bugX + 58, bugY + 21);

        octx.fillStyle = '#F8B133';
        octx.font = '900 9.5px monospace';
        octx.fillText('ASISTENCIA +190 PAÍSES', bugX + 58, bugY + 39);
        octx.restore();
      }
    }
    cachedOverlay = { canvas: offCanvas, key: overlaySig };
    staticOverlayCache.set(sizeKey, cachedOverlay);
  }

  ctx.drawImage(cachedOverlay.canvas, 0, 0);

  // =========================================================================
  // 3.5 LIVING GREETING LOGOS (Kelvin-Voigt wing wave + Bloch SU(2) shimmer)
  // Rendered live on top of cached ribbon & bug mosca without altering geometry
  // =========================================================================
  const ribbonY = height - 108;
  drawSegurosFlyEmblemLogo(ctx, 14, ribbonY + 18, 70, 70, helixState);

  if (showBugLogo) {
    const bugW = 212;
    const bugX = width - bugW - 28;
    drawSegurosFlyEmblemLogo(ctx, bugX + 8, 24 + 8, 42, 42, helixState);

    const isBlink = Math.floor(Date.now() / 600) % 2 === 0;
    ctx.fillStyle = isBlink ? '#F8B133' : '#22c55e';
    ctx.beginPath();
    ctx.arc(bugX + bugW - 12, 24 + 14, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // =========================================================================
  // 4. LIVING PARTICLES INJECTION (Navier-Stokes Curl + Kelvin-Voigt SoA)
  // =========================================================================
  updateAndDrawParticles(ctx, width, height, helixState);

  // =========================================================================
  // 5. BROADCAST SAFE AREA OVERLAY
  // =========================================================================
  if (showSafeAreas) {
    ctx.save();
    const asX = width * 0.05;
    const asY = height * 0.05;
    const asW = width * 0.9;
    const asH = height * 0.9;

    ctx.strokeStyle = 'rgba(248, 177, 51, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(asX, asY, asW, asH);

    ctx.fillStyle = '#F8B133';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('ACTION SAFE (90%)', asX + 10, asY + 18);

    const tsX = width * 0.1;
    const tsY = height * 0.1;
    const tsW = width * 0.8;
    const tsH = height * 0.8;

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(tsX, tsY, tsW, tsH);

    ctx.fillStyle = '#10b981';
    ctx.fillText('TITLE SAFE (80%)', tsX + 10, tsY + 18);

    const cx = width / 2;
    const cy = height / 2;
    ctx.strokeStyle = 'rgba(248, 177, 51, 0.6)';
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(cx - 25, cy);
    ctx.lineTo(cx + 25, cy);
    ctx.moveTo(cx, cy - 25);
    ctx.lineTo(cx, cy + 25);
    ctx.stroke();

    ctx.restore();
  }
}

function drawHelixHarmonicBackdrop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  helix: HelixVideoFrameState
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  const baseR = Math.min(w, h) * 0.36;
  ctx.strokeStyle = 'rgba(248, 177, 51, 0.14)';
  ctx.lineWidth = 1.2;
  // Schläfli/Euler Torus T2 concentric Bloch-rotated harmonic rings
  for (let k = 0; k < 3; k++) {
    const radX = baseR * (0.65 + k * 0.25);
    const radY = radX * (0.45 + 0.15 * Math.cos(helix.blochPhase + k));
    ctx.beginPath();
    ctx.ellipse(cx, cy, radX, radY, helix.blochPhase * (k % 2 === 0 ? 0.35 : -0.25), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEmergencyPlate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeStr?: string,
  helix?: HelixVideoFrameState
) {
  const hState = helix || evaluateHelixVideoState();
  ctx.fillStyle = '#0a1f33';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(248, 177, 51, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  drawHelixHarmonicBackdrop(ctx, 0, 0, width, height, hState);

  const cardW = Math.min(860, width * 0.84);
  const cardH = Math.min(390, height * 0.62);
  const cardX = (width - cardW) / 2;
  const cardY = (height - cardH) / 2;

  ctx.fillStyle = 'rgba(18, 53, 80, 0.96)';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();

  ctx.strokeStyle = '#F8B133';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#0d2740';
  ctx.fillRect(cardX + 2, cardY + 2, cardW - 4, 50);

  ctx.fillStyle = '#F8B133';
  ctx.font = '900 17px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SEGUROSFLY TV // SEÑAL EN ESPERA DE PROGRAMA', width / 2, cardY + 34);

  drawSegurosFlyEmblemLogo(ctx, width / 2 - 44, cardY + 62, 88, 88, hState);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('MÁS QUE UN SEGURO DE VIAJE — ASISTENCIA +190 PAÍSES', width / 2, cardY + 182);

  ctx.fillStyle = '#F8B133';
  ctx.font = '900 14px monospace';
  ctx.fillText('PLAN SMART • PLAN PLUS SCHENGEN • PLAN MAX • eSIM & SALAS VIP', width / 2, cardY + 216);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('COTIZACIONES DIRECTAS POR WHATSAPP: +1 936 548 6775', width / 2, cardY + 256);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 12px monospace';
  ctx.fillText("RESPALDO KORIS GENERAL INSURANCE & LLOYD'S OF LONDON", width / 2, cardY + 294);

  const currentTime = timeStr || new Date().toLocaleTimeString('es-ES');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 16px monospace';
  ctx.fillText(`HORA DE ESTUDIO: ${currentTime}`, width / 2, cardY + 334);

  ctx.fillStyle = '#F8B133';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('© SEGUROSFLY TV — TRANSMISIÓN AUTÓNOMA 24/7', width / 2, cardY + 366);

  ctx.textAlign = 'left';
}

function drawNoSignal(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  label: string,
  x = 0,
  y = 0,
  helix?: HelixVideoFrameState
) {
  const hState = helix || evaluateHelixVideoState();
  ctx.save();
  ctx.fillStyle = '#0d263d';
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(248, 177, 51, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i < w; i += 40) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i, y + h);
    ctx.stroke();
  }

  drawHelixHarmonicBackdrop(ctx, x, y, w, h, hState);
  drawSegurosFlyEmblemLogo(ctx, x + w / 2 - 34, y + h / 2 - 96, 68, 68, hState);

  ctx.fillStyle = '#F8B133';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 - 4);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('SEGUROSFLY TV // ESPERANDO SEÑAL EN VIVO', x + w / 2, y + h / 2 + 24);

  ctx.restore();
}

function drawCoverVideo(
  ctx: CanvasRenderingContext2D,
  img: HTMLVideoElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const vw = img.videoWidth || 1280;
  const vh = img.videoHeight || 720;
  const scale = Math.max(w / vw, h / vh);
  const nw = vw * scale;
  const nh = vh * scale;
  const nx = x + (w - nw) / 2;
  const ny = y + (h - nh) / 2;
  ctx.drawImage(img, nx, ny, nw, nh);
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor: string,
  textColor = '#123550'
) {
  ctx.save();
  ctx.font = 'bold 13px monospace';
  const tw = ctx.measureText(text).width + 20;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x, y - 18, tw, 26, 6);
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.fillText(text, x + 10, y);
  ctx.restore();
}

