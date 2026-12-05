/**
 * SegurosFly TV Core Engine Module
 * Real Deterministic Frame Telemetry, Formal Switcher Guard FSM,
 * Cauchy Optical Dispersion Calculator, P33 Gödel Transition Ledger, and SoA Diagnostics.
 */

import { auditInstructionSequence, GodelAuditResult, globalPauliField } from './helixMathRuntime';
import { SEGUROSFLY_HELIX_MANIFEST } from './helixScriptBridge';

export const AXIOM_FRAME_BUDGET_MS = 16.667; // 60 FPS target budget
export const WEBER_PERCEPTUAL_THRESHOLD_K = 0.045;

export enum DataBandState {
  Standby = 0,
  Active = 1,
}

export interface CoreTelemetrySnapshot {
  avgDrawMs: number;
  maxDrawMs: number;
  measuredFps: number;
  totalFrames: number;
  skippedFrames: number;
  weberSavingsPct: number;
  activeSoaParticles: number;
  soaCapacityBytes: number;
  transitionCount: number;
  lastTransition: string;
  godelAudit: GodelAuditResult;
  pauliFieldBytes: number;
}

export interface CauchySpectralIndices {
  nRed: number;
  nGreen: number;
  nBlue: number;
}

/**
 * Analytical Cauchy dispersion formula: n(lambda) = A + B / lambda^2
 * Evaluated at Fraunhofer wavelengths: Red (700.0nm), Green (546.1nm), Blue (435.8nm).
 */
export function computeCauchySpectralIndices(
  cauchyA = 1.458,
  cauchyB = 0.00354
): CauchySpectralIndices {
  const n = (nm: number) => {
    const um = nm / 1000;
    return cauchyA + cauchyB / (um * um);
  };
  return {
    nRed: n(700.0),
    nGreen: n(546.1),
    nBlue: n(435.8),
  };
}

/**
 * Fixed-capacity Float64Array ring buffer tracking actual browser frame render timings
 * and Weber-Fechner skipped frame telemetry without heap allocations.
 */
class FrameTelemetryEngine {
  private readonly capacity = 120;
  private readonly drawSamples = new Float64Array(120);
  private readonly intervalSamples = new Float64Array(120);
  private writeIndex = 0;
  private filledCount = 0;
  private lastTickTimestamp = 0;
  private totalTicks = 0;
  private skippedTicks = 0;
  private activeSoaParticles = 0;
  private soaBytesAllocated = 0;

  public recordFrame(
    drawDurationMs: number,
    nowMs: number,
    wasSkipped: boolean,
    activeParticles: number,
    soaBytes: number
  ): void {
    this.totalTicks++;
    if (wasSkipped) {
      this.skippedTicks++;
    }
    this.activeSoaParticles = activeParticles;
    this.soaBytesAllocated = soaBytes;

    const deltaMs = this.lastTickTimestamp > 0 ? Math.max(1, nowMs - this.lastTickTimestamp) : 16.667;
    this.lastTickTimestamp = nowMs;

    this.drawSamples[this.writeIndex] = drawDurationMs;
    this.intervalSamples[this.writeIndex] = deltaMs;
    this.writeIndex = (this.writeIndex + 1) % this.capacity;
    if (this.filledCount < this.capacity) {
      this.filledCount++;
    }
  }

  public getSnapshot(guard: FormalLogicGuard): CoreTelemetrySnapshot {
    const count = this.filledCount || 1;
    let drawSum = 0;
    let drawMax = 0;
    let intervalSum = 0;

    for (let i = 0; i < this.filledCount; i++) {
      const d = this.drawSamples[i];
      drawSum += d;
      if (d > drawMax) drawMax = d;
      intervalSum += this.intervalSamples[i];
    }

    const avgDrawMs = this.filledCount > 0 ? drawSum / count : 0;
    const avgIntervalMs = this.filledCount > 0 ? intervalSum / count : 16.667;
    const measuredFps = avgIntervalMs > 0 ? Math.min(120, Math.round(1000 / avgIntervalMs)) : 0;
    const weberSavingsPct =
      this.totalTicks > 0 ? Math.round((this.skippedTicks / this.totalTicks) * 100) : 0;

    return {
      avgDrawMs: Number(avgDrawMs.toFixed(3)),
      maxDrawMs: Number(drawMax.toFixed(3)),
      measuredFps,
      totalFrames: this.totalTicks,
      skippedFrames: this.skippedTicks,
      weberSavingsPct,
      activeSoaParticles: this.activeSoaParticles,
      soaCapacityBytes: this.soaBytesAllocated,
      transitionCount: guard.getTransitionCount(),
      lastTransition: guard.getLastTransition(),
      godelAudit: guard.getGodelAudit(),
      pauliFieldBytes: globalPauliField.arena.byteLength,
    };
  }
}

export class FormalLogicGuard {
  private readonly allowedSources = new Set(['cam1', 'cam2', 'external', 'media', 'pvw_deck']);
  private readonly allowedLayouts = new Set(['full', 'split', 'pip', 'quad']);
  private transitionCount = 0;
  private lastTransition = 'KERN_BOOT -> PGM';
  private opcodeHistory: string[] = [...SEGUROSFLY_HELIX_MANIFEST.opcodes];
  private cachedGodelAudit: GodelAuditResult = auditInstructionSequence(this.opcodeHistory);

  private pushOpcode(op: string) {
    this.opcodeHistory.push(op);
    if (this.opcodeHistory.length > 24) {
      this.opcodeHistory.shift();
    }
    this.cachedGodelAudit = auditInstructionSequence(this.opcodeHistory);
  }

  public validateBusTransition(source: string, target: 'pvw' | 'pgm'): boolean {
    if (!this.allowedSources.has(source)) return false;
    this.transitionCount++;
    this.lastTransition = `${source.toUpperCase()} -> ${target.toUpperCase()}`;
    this.pushOpcode(source.toUpperCase());
    if (target === 'pgm') this.pushOpcode('CUT');
    return true;
  }

  public validateLayoutTransition(layout: string): boolean {
    if (!this.allowedLayouts.has(layout)) return false;
    this.transitionCount++;
    this.lastTransition = `LAYOUT -> ${layout.toUpperCase()}`;
    this.pushOpcode('GEOM_SEAL');
    return true;
  }

  public getTransitionCount(): number {
    return this.transitionCount;
  }

  public getLastTransition(): string {
    return this.lastTransition;
  }

  public getGodelAudit(): GodelAuditResult {
    return this.cachedGodelAudit;
  }
}

export const globalFrameTelemetry = new FrameTelemetryEngine();
export const globalFormalLogicGuard = new FormalLogicGuard();


