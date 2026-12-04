import React, { useState, useEffect } from 'react';
import {
  Activity,
  Cpu,
  Radio,
  BarChart2,
  Info,
  RefreshCw,
  Layers,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Play,
} from 'lucide-react';
import { PlayerStats, Channel } from '../types';
import {
  globalFrameTelemetry,
  globalFormalLogicGuard,
  computeCauchySpectralIndices,
  CoreTelemetrySnapshot,
} from '../services/segurosFlyCore';
import {
  HELIX_RUNE_ALPHABET,
  SAMPLE_BIO_OPTICAL_REACTOR_SCRIPT,
  verifyAndRunHelixScript,
  HelixVerificationReport,
} from '../services/helixMathRuntime';
import { getSoaParticleStats } from '../utils/canvasRenderer';
import { sha256Hex } from '../utils/merkleAssetLedger';

interface DiagnosticPanelProps {
  stats: PlayerStats;
  currentChannel: Channel;
  cauchyGpuEnabled?: boolean;
}

export const DiagnosticPanel: React.FC<DiagnosticPanelProps> = ({
  stats,
  currentChannel,
  cauchyGpuEnabled = false,
}) => {
  const [activeTab, setActiveTab] = useState<'core' | 'helix' | 'telemetry' | 'audio' | 'nodeInfo'>('core');
  const [snapshot, setSnapshot] = useState<CoreTelemetrySnapshot>(() =>
    globalFrameTelemetry.getSnapshot(globalFormalLogicGuard)
  );
  const [soaStats, setSoaStats] = useState(() => getSoaParticleStats());
  const [benchResult, setBenchResult] = useState<string | null>(null);
  const [isBenchmarking, setIsBenchmarking] = useState(false);

  const [helixCode, setHelixCode] = useState<string>(SAMPLE_BIO_OPTICAL_REACTOR_SCRIPT);
  const [helixReport, setHelixReport] = useState<HelixVerificationReport>(() =>
    verifyAndRunHelixScript(SAMPLE_BIO_OPTICAL_REACTOR_SCRIPT)
  );
  const [showTokenTable, setShowTokenTable] = useState<boolean>(false);

  const cauchyIndices = computeCauchySpectralIndices(1.458, 0.00354);

  useEffect(() => {
    const timer = setInterval(() => {
      setSnapshot(globalFrameTelemetry.getSnapshot(globalFormalLogicGuard));
      setSoaStats(getSoaParticleStats());
    }, 500);
    return () => clearInterval(timer);
  }, []);

  const handleRunLiveBenchmark = async () => {
    setIsBenchmarking(true);
    try {
      const t0 = performance.now();
      const scratch = new Float32Array(70000); // 10,000 cells x 7 fields (280 KB)
      for (let i = 0; i < scratch.length; i += 7) {
        scratch[i] = i * 0.001;
        scratch[i + 5] = 0.95;
        scratch[i + 6] = 1.5708;
      }
      const soaMs = performance.now() - t0;

      const t1 = performance.now();
      const digest = await sha256Hex(scratch.buffer);
      const shaMs = performance.now() - t1;

      setBenchResult(
        `10,000 celdas Float32 SoA en ${soaMs.toFixed(2)} ms · SHA-256 (280 KB) en ${shaMs.toFixed(2)} ms · Hash 0x${digest.slice(0, 12)}`
      );
      setSnapshot(globalFrameTelemetry.getSnapshot(globalFormalLogicGuard));
    } finally {
      setIsBenchmarking(false);
    }
  };

  const handleRunHelix = () => {
    setHelixReport(verifyAndRunHelixScript(helixCode));
  };

  return (
    <div className="w-full max-w-[1000px] mx-auto my-2">
      <div className="bg-[#123550] border border-[#2a547a] rounded-2xl p-4 sm:p-5 shadow-xl text-left">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between border-b border-[#2a547a] pb-3.5 mb-4 gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[13px] sm:text-sm">
            <button
              type="button"
              onClick={() => setActiveTab('core')}
              className={`px-3.5 py-2 rounded-xl font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer border whitespace-nowrap ${
                activeTab === 'core'
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:border-[#F8B133]'
              }`}
            >
              <Cpu className="w-4 h-4 shrink-0" />
              <span>Telemetría de Motor</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('helix')}
              className={`px-3.5 py-2 rounded-xl font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer border whitespace-nowrap ${
                activeTab === 'helix'
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:border-[#F8B133]'
              }`}
            >
              <Terminal className="w-4 h-4 shrink-0" />
              <span>HELIX VM &amp; SMT</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('telemetry')}
              className={`px-3.5 py-2 rounded-xl font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer border whitespace-nowrap ${
                activeTab === 'telemetry'
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:border-[#F8B133]'
              }`}
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>Señal y Óptica</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className={`px-3.5 py-2 rounded-xl font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer border whitespace-nowrap ${
                activeTab === 'audio'
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:border-[#F8B133]'
              }`}
            >
              <BarChart2 className="w-4 h-4 shrink-0" />
              <span>Vúmetro de Audio</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('nodeInfo')}
              className={`px-3.5 py-2 rounded-xl font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer border whitespace-nowrap ${
                activeTab === 'nodeInfo'
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:border-[#F8B133]'
              }`}
            >
              <Info className="w-4 h-4 shrink-0" />
              <span>Especificaciones</span>
            </button>
          </div>
        </div>

        {/* Tab: Real Engine Telemetry */}
        {activeTab === 'core' && (
          <div className="space-y-4 text-[13px] sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono tabular-nums">
              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl flex flex-col justify-between gap-2">
                <div className="text-slate-300 text-xs uppercase font-bold font-sans">
                  Tiempo de Cuadro (PGM)
                </div>
                <div className="text-[#F8B133] font-extrabold text-lg">
                  {snapshot.avgDrawMs.toFixed(2)} ms
                </div>
                <div className="pt-2 border-t border-[#2a547a] flex items-center justify-between text-xs text-slate-300">
                  <span>Cadencia real:</span>
                  <span className="text-emerald-300 font-bold">{snapshot.measuredFps} FPS</span>
                </div>
              </div>

              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl flex flex-col justify-between gap-2">
                <div className="text-slate-300 text-xs uppercase font-bold font-sans">
                  Filtro Perceptual (Skip)
                </div>
                <div className="text-emerald-300 font-extrabold text-lg">
                  {snapshot.weberSavingsPct}% omitidos
                </div>
                <div className="pt-2 border-t border-[#2a547a] flex items-center justify-between text-xs text-slate-300">
                  <span>Cuadros omitidos:</span>
                  <span className="text-white font-bold">
                    {snapshot.skippedFrames} / {snapshot.totalFrames}
                  </span>
                </div>
              </div>

              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl flex flex-col justify-between gap-2">
                <div className="text-slate-300 text-xs uppercase font-bold font-sans">
                  Memoria Plana SoA (Zero-GC)
                </div>
                <div className="text-white font-extrabold text-lg">
                  {soaStats.totalBytes + snapshot.pauliFieldBytes} Bytes
                </div>
                <div className="pt-2 border-t border-[#2a547a] flex items-center justify-between text-xs text-slate-300">
                  <span>Partículas activas:</span>
                  <span className="text-[#F8B133] font-bold">
                    {soaStats.activeCount} / {soaStats.capacity}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono tabular-nums text-xs">
              <div className="bg-[#0b2236] border border-[#2a547a] p-3 rounded-xl flex items-center justify-between gap-2">
                <span className="text-slate-300 font-sans font-bold">Firma Gödel P₃₃ (Posicional 64-bit):</span>
                <span className="text-[#F8B133] font-bold">{snapshot.godelAudit.positionalHashHex}</span>
              </div>
              <div className="bg-[#0b2236] border border-[#2a547a] p-3 rounded-xl flex items-center justify-between gap-2">
                <span className="text-slate-300 font-sans font-bold">Residuo P₃₃ / 29-EDO:</span>
                <span className="text-emerald-300 font-bold">
                  Res={snapshot.godelAudit.p33Residue} · {snapshot.godelAudit.mean29EdoHz} Hz
                </span>
              </div>
            </div>

            <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl flex items-center justify-between flex-wrap gap-3">
              <div className="text-xs text-slate-200 font-mono">
                FSM Conmutador: <strong className="text-white">{snapshot.lastTransition}</strong> ({snapshot.transitionCount} transiciones validadas)
              </div>
              <button
                type="button"
                onClick={handleRunLiveBenchmark}
                disabled={isBenchmarking}
                className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-2 transition-all shadow cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isBenchmarking ? 'animate-spin' : ''}`} />
                <span>{isBenchmarking ? 'Midiendo...' : 'Medir SoA y SHA-256'}</span>
              </button>
            </div>

            {benchResult && (
              <div className="bg-[#071624] border border-emerald-500/50 rounded-xl px-3.5 py-2.5 text-xs font-mono text-emerald-300 tabular-nums">
                {benchResult}
              </div>
            )}
          </div>
        )}

        {/* Tab: HELIX VM & SMT Verifier */}
        {activeTab === 'helix' && (
          <div className="space-y-3 text-xs sm:text-[13px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl font-extrabold border ${
                    helixReport.status === 'PROVED_SAFE'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60'
                      : 'bg-red-500/20 text-red-300 border-red-400/60'
                  }`}
                >
                  {helixReport.status === 'PROVED_SAFE' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                  <span>SMT: {helixReport.status}</span>
                </span>
                <span className="text-slate-200 font-mono">
                  P₃₃ Residuo={helixReport.godel.p33Residue} · Pasos={helixReport.stepsExecuted}/500
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTokenTable((prev) => !prev)}
                  className="bg-[#0b2236] hover:bg-[#1a496d] text-white font-bold px-3 py-1.5 rounded-xl border border-[#35648c] cursor-pointer"
                >
                  {showTokenTable ? 'Ocultar Tabla 33 Tokens' : 'Tabla 33 Tokens (P₃₃)'}
                </button>
                <button
                  type="button"
                  onClick={handleRunHelix}
                  className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Verificar + Ejecutar</span>
                </button>
              </div>
            </div>

            {showTokenTable && (
              <div className="bg-[#071624] border border-[#2a547a] rounded-xl p-2.5 max-h-44 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[11px]">
                {HELIX_RUNE_ALPHABET.map((t) => (
                  <div
                    key={t.index}
                    className="bg-[#0b2236] border border-[#254e70] rounded-lg px-2 py-1 flex items-center justify-between gap-1"
                  >
                    <span className="font-bold text-white">
                      <span style={{ color: `hsl(${t.hueDeg}, 88%, 64%)` }}>{t.glyph}</span>{' '}
                      {t.opcode}
                    </span>
                    <span className="text-[#F8B133]">p={t.prime}</span>
                  </div>
                ))}
              </div>
            )}

            <textarea
              value={helixCode}
              onChange={(e) => setHelixCode(e.target.value)}
              rows={9}
              spellCheck={false}
              className="w-full bg-[#071624] text-emerald-200 font-mono text-xs p-3 rounded-xl border border-[#2a547a] focus:border-[#F8B133] outline-none leading-relaxed"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
              <div className="bg-[#0b2236] border border-[#2a547a] p-2.5 rounded-xl">
                <span className="text-slate-400 text-[11px] block">Variables / Contrato</span>
                <span className="text-[#F8B133] font-bold">
                  p_activa = {helixReport.variables.p_activa ?? '—'}
                </span>
              </div>
              <div className="bg-[#0b2236] border border-[#2a547a] p-2.5 rounded-xl">
                <span className="text-slate-400 text-[11px] block">Heap Typestate</span>
                <span className="text-white font-bold">
                  {helixReport.heapUsedBytes}/{helixReport.heapCapacityBytes} B ({helixReport.heapBlocks.length} blks)
                </span>
              </div>
              <div className="bg-[#0b2236] border border-[#2a547a] p-2.5 rounded-xl">
                <span className="text-slate-400 text-[11px] block">Arena Pauli-SoA</span>
                <span className="text-emerald-300 font-bold">
                  {helixReport.soaCells} celdas ({helixReport.soaBytes} B)
                </span>
              </div>
              <div className="bg-[#0b2236] border border-[#2a547a] p-2.5 rounded-xl">
                <span className="text-slate-400 text-[11px] block">Ley Geométrica</span>
                <span className="text-white font-bold">
                  {helixReport.geomSeal ? `${helixReport.geomSeal.topology} (χ=${helixReport.geomSeal.eulerChi})` : 'Sin sello'}
                </span>
              </div>
            </div>

            {helixReport.errors.length > 0 && (
              <div className="bg-red-950/60 border border-red-500/60 rounded-xl p-2.5 font-mono text-red-200 space-y-1">
                {helixReport.errors.map((err, i) => (
                  <div key={i}>{err}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Signal & Optical Cauchy Indices */}
        {activeTab === 'telemetry' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px] font-mono tabular-nums">
              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl">
                <span className="text-slate-300 block uppercase font-sans font-bold text-xs mb-1">Resolución Master</span>
                <span className="text-[#F8B133] font-extrabold text-sm">{stats.resolution}</span>
              </div>

              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl">
                <span className="text-slate-300 block uppercase font-sans font-bold text-xs mb-1">Shader WebGL2 Cauchy</span>
                <span className={`font-extrabold text-sm ${cauchyGpuEnabled ? 'text-emerald-300' : 'text-slate-300'}`}>
                  {cauchyGpuEnabled ? 'Activo en GPU (texSubImage)' : 'Apagado (2D Cached)'}
                </span>
              </div>

              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl">
                <span className="text-slate-300 block uppercase font-sans font-bold text-xs mb-1">Índices Cauchy RGB</span>
                <span className="text-white font-bold text-xs">
                  {cauchyIndices.nRed.toFixed(4)} / {cauchyIndices.nGreen.toFixed(4)} / {cauchyIndices.nBlue.toFixed(4)}
                </span>
              </div>

              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl">
                <span className="text-slate-300 block uppercase font-sans font-bold text-xs mb-1">Canal Base</span>
                <span className="text-white font-extrabold text-xs truncate block">{currentChannel.name}</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab: Audio Spectrum */}
        {activeTab === 'audio' && (
          <div className="p-4 bg-[#0b2236] border border-[#2a547a] rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[13px] text-white font-bold">
              <span>Espectro de Frecuencias de Audio (8 Bandas)</span>
              <span className="text-emerald-300 font-extrabold">Monitor en Tiempo Real</span>
            </div>
            <div className="flex items-end justify-between gap-2 h-24 bg-[#071624] p-3 rounded-xl border border-[#2a547a]">
              {(stats.audioLevels || [25, 45, 65, 50, 70, 40, 30, 20]).map(
                (lvl: number, idx: number) => (
                  <div
                    key={idx}
                    className="flex-1 bg-[#123550] h-full rounded-t-lg overflow-hidden flex flex-col justify-end"
                  >
                    <div
                      className="w-full bg-gradient-to-t from-emerald-500 via-[#F8B133] to-red-500 transition-all duration-300"
                      style={{ height: `${lvl}%` }}
                    />
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* Tab: Architecture Info */}
        {activeTab === 'nodeInfo' && (
          <div className="p-4 bg-[#0b2236] border border-[#2a547a] rounded-xl text-sm text-white leading-relaxed space-y-2">
            <div className="inline-flex items-center gap-2 font-extrabold text-[#F8B133] text-base uppercase">
              <Radio className="w-4 h-4 shrink-0" />
              <span>Centro de Medios SegurosFly TV · Núcleo HELIX</span>
            </div>
            <p className="text-slate-100 text-[13px] sm:text-sm">
              Reproductores 1080p con capa gráfica estática cacheada fuera de pantalla, sprites pre-horneados Zero-GC, salida directa por hardware GPU en Señal TV, filtro perceptual Weber-Fechner, shader óptico Cauchy texSubImage2D en WebGL2, protocolo binario de 24 bytes y verificación determinista HELIX P₃₃ / SMT.
            </p>
            <div className="flex items-center gap-2 text-[#F8B133] font-bold text-[13px] border-t border-[#2a547a] pt-2">
              <Layers className="w-4 h-4 shrink-0" />
              <span>Operación local autónoma sin dependencias de IA ni claves externas.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

