import { LayoutMode, LowerThirdConfig, SourceId } from '../types';

const SEGUROSFLYLogoUrl =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M26 6 C46 22, 68 46, 76 68 C54 58, 34 40, 22 24 C20 16, 22 10, 26 6 Z" fill="%23123550"/><path d="M20 34 C40 48, 60 66, 68 82 C48 75, 30 62, 20 48 C18 42, 18 38, 20 34 Z" fill="%23123550"/><path d="M24 58 C40 69, 54 81, 60 93 C44 88, 30 78, 24 68 Z" fill="%23123550"/><path d="M36 82 C47 89, 55 97, 56 107 C45 104, 37 97, 36 82 Z" fill="%23123550"/><path d="M22 66 C4 84, 18 98, 54 84 C88 70, 108 42, 92 30 C84 24, 72 25, 62 28" stroke="%23F8B133" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M66 21 L54 29 L67 34 Z" fill="%23F8B133"/></svg>';

const SEGUROSFLYLogoImg = new Image();
SEGUROSFLYLogoImg.src = SEGUROSFLYLogoUrl;

const SEGUROSFLYWatermarkImg = new Image();
SEGUROSFLYWatermarkImg.src = SEGUROSFLYLogoUrl;

// =========================================================================
// SEGUROSFLY LIVING PARTICLES ENGINE (GLASSMORPHISM OVERLAY)
// =========================================================================
export interface SegurosFlySparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  colorType: 'gold' | 'navy_sky' | 'champagne' | 'emerald' | 'ice';
  phase: number;
  wobbleSpeed: number;
  rot: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
  sparkle: number;
}

const activeParticles: SegurosFlySparkParticle[] = [];
let floatingParticlesEnabled = false;
let lastParticleSpawnTime = 0;

export function setFloatingParticlesEnabled(enabled: boolean) {
  floatingParticlesEnabled = enabled;
}

export function isFloatingParticlesEnabled(): boolean {
  return floatingParticlesEnabled;
}

export function spawnSegurosFlyParticles(count = 8, originX?: number, originY?: number) {
  const colorTypes: SegurosFlySparkParticle['colorType'][] = [
    'gold',
    'navy_sky',
    'champagne',
    'emerald',
    'ice',
  ];
  for (let i = 0; i < count; i++) {
    const x = originX !== undefined ? originX + (Math.random() * 80 - 40) : Math.random() * 1200 + 40;
    const y = originY !== undefined ? originY + (Math.random() * 60 - 30) : 680 + Math.random() * 40;
    activeParticles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 2.8,
      vy: -1.2 - Math.random() * 2.5,
      size: 14 + Math.random() * 20,
      opacity: 0.85 + Math.random() * 0.15,
      colorType: colorTypes[Math.floor(Math.random() * colorTypes.length)],
      phase: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.02 + Math.random() * 0.04,
      rot: (Math.random() - 0.5) * 0.4,
      rotSpeed: (Math.random() - 0.5) * 0.02,
      life: 0,
      maxLife: 240 + Math.random() * 180,
      sparkle: Math.random() * Math.PI * 2,
    });
  }
  if (activeParticles.length > 80) {
    activeParticles.splice(0, activeParticles.length - 80);
  }
}

function updateAndDrawParticles(ctx: CanvasRenderingContext2D, width: number, height: number) {
  if (!floatingParticlesEnabled && activeParticles.length === 0) return;

  const now = performance.now();
  if (floatingParticlesEnabled && activeParticles.length < 22 && now - lastParticleSpawnTime > 450) {
    lastParticleSpawnTime = now;
    spawnSegurosFlyParticles(1, Math.random() * (width - 160) + 80, height - 90);
  }

  for (let i = activeParticles.length - 1; i >= 0; i--) {
    const p = activeParticles[i];
    p.life++;
    p.phase += p.wobbleSpeed;
    p.sparkle += 0.08;
    p.rot += p.rotSpeed;

    p.x += p.vx + Math.sin(p.phase) * 1.1;
    p.y += p.vy;

    if (p.x < 30) {
      p.x = 30;
      p.vx = Math.abs(p.vx) * 0.8;
    }
    if (p.x > width - 30) {
      p.x = width - 30;
      p.vx = -Math.abs(p.vx) * 0.8;
    }

    let currentAlpha = p.opacity;
    if (p.y < 80) currentAlpha *= Math.max(0, p.y / 80);
    if (p.life > p.maxLife - 60) currentAlpha *= (p.maxLife - p.life) / 60;

    if (p.life >= p.maxLife || p.y < -40 || currentAlpha <= 0.01) {
      activeParticles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot + Math.sin(p.phase * 0.5) * 0.15);
    ctx.globalAlpha = Math.max(0, Math.min(1, currentAlpha));

    const s = p.size * (0.9 + Math.sin(p.phase * 2) * 0.1);
    const grad = ctx.createRadialGradient(0, 0, s * 0.08, 0, 0, s * 1.1);
    if (p.colorType === 'gold' || p.colorType === 'champagne') {
      grad.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
      grad.addColorStop(0.5, 'rgba(248, 177, 51, 0.85)');
      grad.addColorStop(1, 'rgba(18, 53, 80, 0.35)');
    } else {
      grad.addColorStop(0, 'rgba(240, 249, 255, 0.96)');
      grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.78)');
      grad.addColorStop(1, 'rgba(18, 53, 80, 0.3)');
    }

    ctx.shadowColor = 'rgba(248, 177, 51, 0.65)';
    ctx.shadowBlur = 12;

    // 4-point corporate aviation glint / beacon star
    const inner = s * 0.24;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.72);
    ctx.quadraticCurveTo(inner * 0.4, -inner * 0.4, s * 0.72, 0);
    ctx.quadraticCurveTo(inner * 0.4, inner * 0.4, 0, s * 0.72);
    ctx.quadraticCurveTo(-inner * 0.4, inner * 0.4, -s * 0.72, 0);
    ctx.quadraticCurveTo(-inner * 0.4, -inner * 0.4, 0, -s * 0.72);
    ctx.closePath();

    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.stroke();

    ctx.restore();
  }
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

export function drawFacetedDiamondLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) * 0.48;

  ctx.fillStyle = '#123550';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F8B133';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.1, cy - r * 0.25, r * 0.45, r * 0.14, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7DD3FC';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.05, cy + r * 0.05, r * 0.42, r * 0.13, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#F8B133';
  ctx.lineWidth = Math.max(2.5, r * 0.14);
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, cy + r * 0.35);
  ctx.quadraticCurveTo(cx, cy - r * 0.1, cx + r * 0.58, cy - r * 0.3);
  ctx.stroke();
  ctx.restore();
}

export interface ActiveTravelSlotInfo {
  index: number;
  total: number;
  title: string;
  subtitle: string;
  destination: string;
  fileName: string;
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
  isStartupCover?: boolean;
  coverSubtitle?: string;
  activeTravelSlot?: ActiveTravelSlotInfo | null;
  commercialCountdown?: number;
  studioTimeStr?: string;
  weatherText?: string;
  showSafeAreas?: boolean;
}

const lastFrameCache = new Map<SourceId, HTMLCanvasElement>();

function captureVideoFrame(sourceId: SourceId, video: HTMLVideoElement) {
  if (typeof document === 'undefined' || video.readyState < 2 || video.videoWidth <= 0) return;
  let cached = lastFrameCache.get(sourceId);
  if (!cached) {
    cached = document.createElement('canvas');
    cached.width = 1280;
    cached.height = 720;
    lastFrameCache.set(sourceId, cached);
  }
  const cctx = cached.getContext('2d');
  if (cctx) {
    cctx.drawImage(video, 0, 0, cached.width, cached.height);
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
    isStartupCover = false,
    coverSubtitle,
    activeTravelSlot = null,
    commercialCountdown = 0,
    studioTimeStr,
    showSafeAreas = false,
  } = options;

  const width = canvas.width;
  const height = canvas.height;

  ctx.fillStyle = '#091522';
  ctx.fillRect(0, 0, width, height);

  if (isStartupCover) {
    drawSegurosFlyStartupCover(ctx, width, height, studioTimeStr, coverSubtitle);
    return;
  }

  if (isPanicMode) {
    drawEmergencyPlate(ctx, width, height, studioTimeStr);
    return;
  }

  const primaryVideo = sourcesMap.get(pgmSourceId);
  const secondaryVideo = sourcesMap.get(pipSourceId);

  // 1. DRAW VIDEO LAYOUT
  if (layoutMode === 'full') {
    if (primaryVideo && primaryVideo.readyState >= 2) {
      ctx.drawImage(primaryVideo, 0, 0, width, height);
      captureVideoFrame(pgmSourceId, primaryVideo);
    } else if (lastFrameCache.has(pgmSourceId)) {
      const cached = lastFrameCache.get(pgmSourceId)!;
      ctx.drawImage(cached, 0, 0, width, height);
    } else if ((pgmSourceId === 'external' || pgmSourceId === 'media') && activeTravelSlot) {
      drawTravelDocumentaryFrame(ctx, width, height, activeTravelSlot);
    } else {
      drawNoSignal(ctx, width, height, `SEÑAL ${pgmSourceId.toUpperCase()} SINTONIZANDO...`);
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
  // 2. UNIFIED SINGLE AMPLIFIED BROADCAST RIBBON (108px)
  // =========================================================================
  const ribbonHeight = 108;
  const ribbonY = height - ribbonHeight;

  const ribbonGrad = ctx.createLinearGradient(0, ribbonY, 0, height);
  ribbonGrad.addColorStop(0, '#123550');
  ribbonGrad.addColorStop(0.5, '#0d2940');
  ribbonGrad.addColorStop(1, '#091d2e');
  ctx.fillStyle = ribbonGrad;
  ctx.fillRect(0, ribbonY, width, ribbonHeight);

  const borderGrad = ctx.createLinearGradient(0, ribbonY, width, ribbonY);
  borderGrad.addColorStop(0, '#F8B133');
  borderGrad.addColorStop(0.5, '#FFE08A');
  borderGrad.addColorStop(1, '#F8B133');
  ctx.fillStyle = borderGrad;
  ctx.fillRect(0, ribbonY - 4, width, 4);

  // --- SECCIÓN IZQUIERDA: LOGO Y BADGE OFICIAL SEGUROSFLY ---
  const stationBadgeWidth = 270;
  const stationGrad = ctx.createLinearGradient(0, ribbonY, stationBadgeWidth, ribbonY);
  stationGrad.addColorStop(0, '#0a2033');
  stationGrad.addColorStop(1, '#123550');
  ctx.fillStyle = stationGrad;
  ctx.fillRect(0, ribbonY, stationBadgeWidth, ribbonHeight);

  drawFacetedDiamondLogo(ctx, 14, ribbonY + 24, 68, 54);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 18px "Arial Black", sans-serif';
  ctx.fillText('SEGUROSFLY TV', 92, ribbonY + 38);

  ctx.fillStyle = '#F8B133';
  ctx.font = '900 11px monospace';
  ctx.fillText('ASISTENCIA +190 PAÍSES', 92, ribbonY + 58);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 10.5px monospace';
  ctx.fillText(
    (lowerThird.location || 'segurosfly.com • 24/7').slice(0, 26),
    92,
    ribbonY + 78
  );

  ctx.fillStyle = borderGrad;
  ctx.fillRect(stationBadgeWidth, ribbonY, 3, ribbonHeight);

  // --- SECCIÓN CENTRAL: PROMOCIÓN / PLAN / TITULARES ---
  let contentStartX = stationBadgeWidth + 18;

  const productImg = lowerThird.imageUrl ? getOrLoadMediaImage(lowerThird.imageUrl) : null;
  if (productImg) {
    const imgSize = 86;
    const imgX = contentStartX;
    const imgY = ribbonY + 11;

    ctx.save();
    ctx.fillStyle = '#091d2e';
    ctx.beginPath();
    ctx.roundRect(imgX - 2, imgY - 2, imgSize + 4, imgSize + 4, 10);
    ctx.fill();

    ctx.strokeStyle = '#F8B133';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(imgX, imgY, imgSize, imgSize, 8);
    ctx.clip();
    ctx.drawImage(productImg, imgX, imgY, imgSize, imgSize);
    ctx.restore();

    contentStartX += imgSize + 16;
  }

  const tagY = ribbonY + 27;
  let currentTagX = contentStartX;

  if (lowerThird.productBadge) {
    const badgeText = lowerThird.productBadge.toUpperCase();
    ctx.font = '900 11px monospace';
    const bWidth = ctx.measureText(badgeText).width + 18;
    ctx.fillStyle = '#F8B133';
    ctx.beginPath();
    ctx.roundRect(currentTagX, tagY - 14, bWidth, 21, 5);
    ctx.fill();
    ctx.fillStyle = '#123550';
    ctx.fillText(badgeText, currentTagX + 9, tagY + 1);
    currentTagX += bWidth + 10;
  }

  if (lowerThird.priceTag) {
    const priceText = `PLANES: ${lowerThird.priceTag}`;
    ctx.font = '900 13px "Arial Black", sans-serif';
    const pWidth = ctx.measureText(priceText).width + 20;
    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.roundRect(currentTagX, tagY - 15, pWidth, 22, 5);
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(priceText, currentTagX + 10, tagY + 1);
  }

  const titleText =
    lowerThird.enabled && lowerThird.title
      ? lowerThird.title
      : 'SEGUROSFLY TV // MÁS QUE UN SEGURO DE VIAJE';

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px "Arial Black", sans-serif';
  ctx.fillText(titleText, contentStartX, ribbonY + 58);

  const subtitleText =
    lowerThird.enabled && lowerThird.subtitle
      ? lowerThird.subtitle
      : 'ASISTENCIA MÉDICA INTERNACIONAL +190 PAÍSES • DESDE USD $0.99/DÍA';

  ctx.fillStyle = '#F8B133';
  ctx.font = 'bold 13.5px monospace';
  ctx.fillText(subtitleText, contentStartX, ribbonY + 84);

  // --- SECCIÓN DERECHA: WHATSAPP DIRECTO + QR ---
  const rightBoxWidth = 276;
  const rightBoxX = width - rightBoxWidth - 12;
  const qrSize = 76;
  const qrX = rightBoxX + rightBoxWidth - qrSize - 10;
  const qrY = ribbonY + 16;

  const wsNumber = lowerThird.whatsapp || '+1 936 548 6775';
  const qrData = lowerThird.catalogUrl || 'https://wa.me/19365486775';

  drawMiniQRCode(ctx, qrX, qrY, qrSize, qrData);

  const infoX = rightBoxX;
  ctx.fillStyle = '#4ADE80';
  ctx.font = '900 12px "Arial Black", sans-serif';
  ctx.fillText('COTIZA POR WHATSAPP:', infoX, ribbonY + 34);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 15px monospace';
  ctx.fillText(wsNumber, infoX, ribbonY + 55);

  ctx.fillStyle = '#F8B133';
  ctx.font = 'bold 10.5px sans-serif';
  ctx.fillText('ESCANEA EL QR EN VIVO', infoX, ribbonY + 76);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 9.5px monospace';
  ctx.fillText('EMISIÓN DIGITAL 24/7', infoX, ribbonY + 91);

  // =========================================================================
  // 3. TOP-RIGHT STATION BUG ON CANVAS
  // =========================================================================
  if (showBugLogo) {
    ctx.save();
    const bugW = 205;
    const bugH = 56;
    const bugX = width - bugW - 28;
    const bugY = 24;

    ctx.fillStyle = 'rgba(18, 53, 80, 0.90)';
    ctx.beginPath();
    ctx.roundRect(bugX, bugY, bugW, bugH, 12);
    ctx.fill();

    ctx.strokeStyle = 'rgba(248, 177, 51, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    drawFacetedDiamondLogo(ctx, bugX + 8, bugY + 11, 38, 34);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 16px "Arial Black", sans-serif';
    ctx.fillText('SEGUROSFLY TV', bugX + 54, bugY + 21);

    ctx.fillStyle = '#F8B133';
    ctx.font = '900 9.5px monospace';
    ctx.fillText('ASISTENCIA +190 PAÍSES', bugX + 54, bugY + 38);

    const isBlink = Math.floor(Date.now() / 600) % 2 === 0;
    ctx.fillStyle = isBlink ? '#F8B133' : '#22c55e';
    ctx.beginPath();
    ctx.arc(bugX + bugW - 12, bugY + 14, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // =========================================================================
  // 4. LIVING PARTICLES INJECTION
  // =========================================================================
  updateAndDrawParticles(ctx, width, height);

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

function drawSegurosFlyStartupCover(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeStr?: string,
  coverSubtitle?: string
) {
  const now = Date.now();
  const s = width / 1280;

  // 1. Studio Hero Dark Backdrop (#000 -> #0c2238) matching segurosfly.com
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#000000');
  bgGrad.addColorStop(0.58, '#081828');
  bgGrad.addColorStop(1, '#123550');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Bottom radial studio glow (.hb-resplandor)
  const glowGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 1.02,
    height * 0.05,
    width * 0.5,
    height * 0.92,
    width * 0.65
  );
  glowGrad.addColorStop(0, 'rgba(106, 156, 217, 0.34)');
  glowGrad.addColorStop(0.45, 'rgba(18, 53, 80, 0.72)');
  glowGrad.addColorStop(0.75, 'rgba(18, 53, 80, 0.20)');
  glowGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, height * 0.35, width, height * 0.65);

  // 2. Signature Top LED Studio Light Bar (.hb-lampara / .hb-tubo / .hb-cono)
  const lampLeft = width * 0.1;
  const lampRight = width * 0.9;
  const lampW = lampRight - lampLeft;
  const lampY = 76 * s;
  const lampH = 11 * s;

  // Hanging cables
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = Math.max(1.5, 1.5 * s);
  ctx.beginPath();
  ctx.moveTo(width * 0.24, 0);
  ctx.lineTo(width * 0.24, lampY);
  ctx.moveTo(width * 0.76, 0);
  ctx.lineTo(width * 0.76, lampY);
  ctx.stroke();

  // Warm gold cone light beam
  const coneGrad = ctx.createRadialGradient(
    width * 0.5,
    lampY + lampH,
    10 * s,
    width * 0.5,
    lampY + lampH,
    width * 0.45
  );
  coneGrad.addColorStop(0, 'rgba(248, 177, 51, 0.24)');
  coneGrad.addColorStop(0.5, 'rgba(248, 177, 51, 0.08)');
  coneGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = coneGrad;
  ctx.fillRect(0, lampY, width, height * 0.42);

  // LED Tube
  ctx.save();
  ctx.shadowColor = 'rgba(248, 177, 51, 0.92)';
  ctx.shadowBlur = 28 * s;
  const tubeGrad = ctx.createLinearGradient(lampLeft, lampY, lampLeft, lampY + lampH);
  tubeGrad.addColorStop(0, '#fff7e3');
  tubeGrad.addColorStop(0.35, '#ffffff');
  tubeGrad.addColorStop(0.7, '#ffe2a1');
  tubeGrad.addColorStop(1, '#F8B133');
  ctx.fillStyle = tubeGrad;
  ctx.beginPath();
  ctx.roundRect(lampLeft, lampY, lampW, lampH, 8 * s);
  ctx.fill();

  // Shimmer travel pulse across LED bar
  const shimmerProgress = (now % 4500) / 4500;
  const shimmerX = lampLeft + shimmerProgress * (lampW - 140 * s);
  const shimmerGrad = ctx.createLinearGradient(shimmerX, lampY, shimmerX + 140 * s, lampY);
  shimmerGrad.addColorStop(0, 'transparent');
  shimmerGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
  shimmerGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = shimmerGrad;
  ctx.fillRect(lampLeft, lampY, lampW, lampH);
  ctx.restore();

  // Metal end caps
  ctx.fillStyle = '#33363f';
  ctx.fillRect(lampLeft - 6 * s, lampY - 2 * s, 16 * s, lampH + 4 * s);
  ctx.fillRect(lampRight - 10 * s, lampY - 2 * s, 16 * s, lampH + 4 * s);

  // 3. Subtle flight path contrail & glider accent
  const drift = Math.sin(now * 0.0012) * 8 * s;
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 177, 51, 0.45)';
  ctx.lineWidth = 3 * s;
  ctx.setLineDash([10 * s, 8 * s]);
  ctx.beginPath();
  ctx.moveTo(width * 0.08, height * 0.72);
  ctx.quadraticCurveTo(width * 0.52, height * 0.48, width * 0.87, height * 0.25 + drift);
  ctx.stroke();
  ctx.setLineDash([]);

  // Stylized plane icon at trajectory tip
  const px = width * 0.87;
  const py = height * 0.25 + drift;
  ctx.translate(px, py);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#F8B133';
  ctx.beginPath();
  ctx.moveTo(18 * s, 0);
  ctx.lineTo(-14 * s, -11 * s);
  ctx.lineTo(-8 * s, 0);
  ctx.lineTo(-14 * s, 11 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 4. Central Brand Emblem & Headlines
  const logoSize = 112 * s;
  const logoX = width * 0.5 - logoSize / 2;
  const logoY = height * 0.23;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(logoX - 10 * s, logoY - 10 * s, logoSize + 20 * s, logoSize + 20 * s, 26 * s);
  ctx.fill();
  ctx.strokeStyle = '#F8B133';
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  if (SEGUROSFLYLogoImg.complete && SEGUROSFLYLogoImg.naturalWidth > 0) {
    ctx.drawImage(SEGUROSFLYLogoImg, logoX, logoY, logoSize, logoSize);
  } else {
    drawFacetedDiamondLogo(ctx, logoX, logoY, logoSize, logoSize);
  }
  ctx.restore();

  ctx.textAlign = 'center';

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(54 * s)}px "Arial Black", sans-serif`;
  ctx.fillText('SEGUROSFLY TV', width * 0.5, height * 0.51);

  ctx.fillStyle = '#F8B133';
  ctx.font = `800 ${Math.round(25 * s)}px sans-serif`;
  ctx.fillText('MÁS QUE UN SEGURO DE VIAJE — PARA VIAJAR TRANQUILO.', width * 0.5, height * 0.585);

  // Metrics Bar
  const pillW = width * 0.74;
  const pillH = 54 * s;
  const pillX = (width - pillW) / 2;
  const pillY = height * 0.64;

  ctx.fillStyle = 'rgba(18, 53, 80, 0.92)';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 16 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 177, 51, 0.85)';
  ctx.lineWidth = 2 * s;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(17 * s)}px monospace`;
  ctx.fillText(
    '+2.900 VIAJEROS PROTEGIDOS   •   +190 PAÍSES CON COBERTURA   •   ATENCIÓN 24/7',
    width * 0.5,
    pillY + 34 * s
  );

  // Corporate Backing & WhatsApp
  ctx.fillStyle = '#E2E8F0';
  ctx.font = `700 ${Math.round(15 * s)}px sans-serif`;
  ctx.fillText(
    "RESPALDO KORIS GENERAL INSURANCE & LLOYD'S OF LONDON   •   WHATSAPP +1 936 548 6775",
    width * 0.5,
    height * 0.775
  );

  // Live Status & Clock Ribbon at Bottom
  const footerH = 66 * s;
  const footerY = height - footerH;
  ctx.fillStyle = '#091b2c';
  ctx.fillRect(0, footerY, width, footerH);
  ctx.fillStyle = '#F8B133';
  ctx.fillRect(0, footerY, width, 4 * s);

  const pulseOn = Math.floor(now / 700) % 2 === 0;
  ctx.fillStyle = pulseOn ? '#F8B133' : '#34d399';
  ctx.beginPath();
  ctx.arc(46 * s, footerY + footerH / 2, 7 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(16 * s)}px sans-serif`;
  ctx.fillText(
    coverSubtitle || 'CARÁTULA OFICIAL DE INICIO • PREVIA VERDE LISTA • PULSA AL AIRE PARA TRANSMITIR',
    70 * s,
    footerY + footerH / 2 + 6 * s
  );

  const currentTime = timeStr || new Date().toLocaleTimeString('es-ES');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F8B133';
  ctx.font = `900 ${Math.round(18 * s)}px monospace`;
  ctx.fillText(`ESTUDIO ${currentTime}`, width - 36 * s, footerY + footerH / 2 + 6 * s);

  ctx.textAlign = 'left';
}

function drawTravelDocumentaryFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  slot: ActiveTravelSlotInfo
) {
  const now = Date.now();
  const s = width / 1280;

  // Cinematic travel ocean-to-navy backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#071624');
  bg.addColorStop(0.5, '#123550');
  bg.addColorStop(1, '#081a2c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Animated latitude/longitude travel arcs
  ctx.save();
  const cx = width * 0.5;
  const cy = height * 0.43;
  const baseR = 175 * s;

  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i === 1 ? 'rgba(248, 177, 51, 0.35)' : 'rgba(125, 211, 252, 0.22)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(cx, cy, baseR, baseR * (0.38 + i * 0.26), (now * 0.00018) * (i % 2 === 0 ? 1 : -1), 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(248, 177, 51, 0.5)';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
  ctx.stroke();

  // Orbiting flight beacon
  const angle = (now * 0.0011) % (Math.PI * 2);
  const bx = cx + Math.cos(angle) * baseR;
  const by = cy + Math.sin(angle) * (baseR * 0.56);
  ctx.fillStyle = '#F8B133';
  ctx.beginPath();
  ctx.arc(bx, by, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Broadcast Documentary Card
  const cardW = Math.min(920 * s, width * 0.84);
  const cardH = 260 * s;
  const cardX = (width - cardW) / 2;
  const cardY = (height - 108 * s - cardH) / 2;

  ctx.save();
  ctx.fillStyle = 'rgba(11, 34, 54, 0.86)';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 20 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 177, 51, 0.88)';
  ctx.lineWidth = 2.5 * s;
  ctx.stroke();

  ctx.textAlign = 'center';

  // Slot Pill
  const pillW = 310 * s;
  const pillH = 34 * s;
  ctx.fillStyle = '#F8B133';
  ctx.beginPath();
  ctx.roundRect(width * 0.5 - pillW / 2, cardY + 24 * s, pillW, pillH, 10 * s);
  ctx.fill();

  ctx.fillStyle = '#123550';
  ctx.font = `900 ${Math.round(15 * s)}px monospace`;
  ctx.fillText(
    `CÁPSULA DE VIAJE ${slot.index} DE ${slot.total} • BUCLE 24/7`,
    width * 0.5,
    cardY + 46 * s
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(28 * s)}px "Arial Black", sans-serif`;
  ctx.fillText(slot.title, width * 0.5, cardY + 104 * s);

  ctx.fillStyle = '#F8B133';
  ctx.font = `800 ${Math.round(18 * s)}px sans-serif`;
  ctx.fillText(slot.destination, width * 0.5, cardY + 144 * s);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `700 ${Math.round(14 * s)}px monospace`;
  ctx.fillText(slot.subtitle, width * 0.5, cardY + 184 * s);

  ctx.fillStyle = '#94A3B8';
  ctx.font = `700 ${Math.round(13 * s)}px monospace`;
  ctx.fillText(
    `FUENTE EN PARRILLA: /media-segurosfly/${slot.fileName}`,
    width * 0.5,
    cardY + 224 * s
  );

  ctx.textAlign = 'left';
  ctx.restore();
}

function drawEmergencyPlate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeStr?: string
) {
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

  drawFacetedDiamondLogo(ctx, width / 2 - 46, cardY + 68, 92, 76);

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
  y = 0
) {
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

  ctx.fillStyle = '#F8B133';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 - 10);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('SEGUROSFLY TV // ESPERANDO SEÑAL EN VIVO', x + w / 2, y + h / 2 + 20);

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

