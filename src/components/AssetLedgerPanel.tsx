import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  FileCode2,
  Download,
  CheckCircle2,
  AlertTriangle,
  Hash,
  Coins,
  Trash2,
  Layers,
} from 'lucide-react';
import {
  ScheduleItem,
  MediaClip,
  LowerThirdConfig,
  TickerItem,
} from '../types';
import {
  MerkleTreeAsset,
  MerkleProofStep,
  EmissionAssetReceipt,
  RoyaltySplitConfig,
  getOrCreateStationIdentity,
  tokenizeMediaAssetWithMerkle,
  buildMerkleProof,
  verifyMerkleProof,
  loadMerkleAssets,
  loadEmissionReceipts,
  verifyEmissionReceipt,
  loadRoyaltySplitConfig,
  saveRoyaltySplitConfig,
  clearEmissionReceipts,
  buildSignedBroadcastRecipe,
} from '../utils/merkleAssetLedger';

interface AssetLedgerPanelProps {
  scheduleItems: ScheduleItem[];
  mediaClips: MediaClip[];
  lowerThird: LowerThirdConfig;
  tickerItems: TickerItem[];
  cauchyGpuEnabled: boolean;
  receiptsVersion: number;
}

export const AssetLedgerPanel: React.FC<AssetLedgerPanelProps> = ({
  scheduleItems,
  mediaClips,
  lowerThird,
  tickerItems,
  cauchyGpuEnabled,
  receiptsVersion,
}) => {
  const [nodeFingerprint, setNodeFingerprint] = useState<string>('Generando llave ECDSA P-256...');
  const [assets, setAssets] = useState<MerkleTreeAsset[]>(() => loadMerkleAssets());
  const [receipts, setReceipts] = useState<EmissionAssetReceipt[]>(() => loadEmissionReceipts());
  const [verifiedMap, setVerifiedMap] = useState<Record<string, boolean>>({});
  const [splitConfig, setSplitConfig] = useState<RoyaltySplitConfig>(() => loadRoyaltySplitConfig());

  const [selectedSourceKey, setSelectedSourceKey] = useState<string>('');
  const [isHashing, setIsHashing] = useState(false);
  const [hashError, setHashError] = useState<string | null>(null);
  const [activeAsset, setActiveAsset] = useState<MerkleTreeAsset | null>(() => loadMerkleAssets()[0] || null);
  const [selectedChunkIdx, setSelectedChunkIdx] = useState<number>(0);
  const [proofSteps, setProofSteps] = useState<MerkleProofStep[]>([]);
  const [proofStatus, setProofStatus] = useState<'idle' | 'valid' | 'tampered'>('idle');
  const [tamperTest, setTamperTest] = useState<boolean>(false);
  const [recipeStatus, setRecipeStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getOrCreateStationIdentity().then((id) => {
      if (active) setNodeFingerprint(id.fingerprint);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const loaded = loadEmissionReceipts();
    setReceipts(loaded);
  }, [receiptsVersion]);

  const availableMedia = React.useMemo(() => {
    const list: Array<{
      key: string;
      id: string;
      title: string;
      url: string;
      assetType: 'program' | 'commercial';
    }> = [];
    scheduleItems.forEach((s) => {
      const url = s.mediaUrl || s.items?.[0]?.mediaUrl || '';
      if (url) {
        list.push({
          key: `prog:${s.id}`,
          id: s.id,
          title: s.title,
          url,
          assetType: 'program',
        });
      }
    });
    mediaClips.forEach((c) => {
      if (c.url) {
        list.push({
          key: `clip:${c.id}`,
          id: c.id,
          title: c.title,
          url: c.url,
          assetType: 'commercial',
        });
      }
    });
    return list;
  }, [scheduleItems, mediaClips]);

  useEffect(() => {
    if (!selectedSourceKey && availableMedia.length > 0) {
      setSelectedSourceKey(availableMedia[0].key);
    }
  }, [availableMedia, selectedSourceKey]);

  const handleTokenizeSelected = async () => {
    const target = availableMedia.find((m) => m.key === selectedSourceKey);
    if (!target) return;
    setIsHashing(true);
    setHashError(null);
    try {
      const result = await tokenizeMediaAssetWithMerkle({
        assetId: target.id,
        title: target.title,
        assetType: target.assetType,
        sourceUrl: target.url,
      });
      setAssets(loadMerkleAssets());
      setActiveAsset(result);
      setSelectedChunkIdx(0);
      setProofStatus('idle');
    } catch (err) {
      setHashError(err instanceof Error ? err.message : 'No se pudo procesar el activo binario');
    } finally {
      setIsHashing(false);
    }
  };

  const handleVerifyChunkProof = async (simulateTamper: boolean) => {
    if (!activeAsset || activeAsset.chunkHashes.length === 0) return;
    const idx = Math.min(Math.max(0, selectedChunkIdx), activeAsset.chunkHashes.length - 1);
    const steps = await buildMerkleProof(activeAsset.chunkHashes, idx);
    const leafHash = simulateTamper
      ? `${activeAsset.chunkHashes[idx].slice(0, -1)}${activeAsset.chunkHashes[idx].endsWith('0') ? '1' : '0'}`
      : activeAsset.chunkHashes[idx];
    const ok = await verifyMerkleProof(leafHash, steps, activeAsset.merkleRoot);
    setTamperTest(simulateTamper);
    setProofSteps(steps);
    setProofStatus(ok ? 'valid' : 'tampered');
  };

  const handleVerifyAllReceipts = async () => {
    const results: Record<string, boolean> = {};
    for (const r of receipts) {
      results[r.receiptId] = await verifyEmissionReceipt(r);
    }
    setVerifiedMap(results);
  };

  const handleUpdateSplit = (field: keyof RoyaltySplitConfig, val: number) => {
    const next = { ...splitConfig, [field]: Math.max(0, val) };
    setSplitConfig(next);
    saveRoyaltySplitConfig(next);
  };

  const handleExportRecipe = async () => {
    const recipe = await buildSignedBroadcastRecipe({
      cauchyA: 1.458,
      cauchyB: 0.00354,
      cauchyGpuEnabled,
      lowerThird: {
        enabled: lowerThird.enabled,
        title: lowerThird.title,
        subtitle: lowerThird.subtitle,
        location: lowerThird.location,
        priceTag: lowerThird.priceTag,
        whatsapp: lowerThird.whatsapp,
        productBadge: lowerThird.productBadge,
      },
      activeTickers: tickerItems.filter((t) => t.active).map((t) => t.text),
      activeAssetMerkleRoot: activeAsset?.merkleRoot || 'NO_ACTIVE_MEDIA_ROOT',
    });

    const json = JSON.stringify(recipe, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `segurosfly-receta-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setRecipeStatus(`Receta firmada generada (${recipe.recipeBytes} bytes, Raíz ${recipe.merkleRoot.slice(0, 14)}...)`);
  };

  const handleExportAuditLedger = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      stationNodeFingerprint: nodeFingerprint,
      royaltySplitConfig: splitConfig,
      merkleAssets: assets,
      signedEmissionReceipts: receipts,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `segurosfly-auditoria-merkle-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalGrossUsd = receipts.reduce((acc, r) => acc + r.grossValueUsd, 0);

  return (
    <div className="w-full bg-[#123550] text-white border border-[#2a547a] rounded-2xl p-4 sm:p-5 shadow-xl text-left space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#254e70]">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-white tracking-wide uppercase">
            Activos Digitales, Árbol de Merkle y Regalías
          </h3>
          <p className="text-xs text-slate-300 mt-0.5 font-mono tabular-nums">
            Identidad ECDSA P-256: <span className="text-[#F8B133] font-bold">{nodeFingerprint}</span> · Cómputo criptográfico 100% local
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportRecipe}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0b2236] hover:bg-[#184366] text-[#F8B133] border border-[#F8B133]/60 text-xs font-extrabold transition cursor-pointer whitespace-nowrap"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Exportar Receta Ligera</span>
          </button>
          <button
            type="button"
            onClick={handleExportAuditLedger}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] text-xs font-extrabold transition cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Auditoría JSON</span>
          </button>
        </div>
      </div>

      {recipeStatus && (
        <div className="bg-[#0b2236] border border-emerald-500/60 rounded-xl px-3.5 py-2 text-xs text-emerald-300 font-mono">
          {recipeStatus}
        </div>
      )}

      {/* Section 1: Chunked SHA-256 Merkle Tokenizer */}
      <section className="space-y-3 pb-4 border-b border-[#254e70]">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#F8B133] uppercase">
            <Hash className="w-4 h-4 shrink-0" />
            <span>1. Tokenización por Fragmentos SHA-256 y Prueba de Inclusión</span>
          </div>
          <span className="text-xs text-slate-300 font-mono tabular-nums">
            {assets.length} activos certificados
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSourceKey}
            onChange={(e) => setSelectedSourceKey(e.target.value)}
            className="flex-1 min-w-[220px] bg-[#0b2236] text-white border border-[#35648c] rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-[#F8B133]"
          >
            {availableMedia.length === 0 ? (
              <option value="">Carga un video en Videoteca o Comerciales para certificarlo</option>
            ) : (
              availableMedia.map((m) => (
                <option key={m.key} value={m.key}>
                  [{m.assetType === 'program' ? 'VIDEOTECA' : 'COMERCIAL'}] {m.title}
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            disabled={isHashing || availableMedia.length === 0}
            onClick={handleTokenizeSelected}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-extrabold transition cursor-pointer whitespace-nowrap"
          >
            {isHashing ? 'Calculando SHA-256...' : 'Generar Árbol de Merkle'}
          </button>
        </div>

        {hashError && (
          <div className="text-xs text-red-300 bg-red-950/50 border border-red-500/50 rounded-xl px-3 py-2">
            {hashError}
          </div>
        )}

        {activeAsset && (
          <div className="bg-[#0b2236] border border-[#2a547a] rounded-xl p-3.5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-white text-sm">{activeAsset.title}</span>
              <span className="font-mono text-slate-300 tabular-nums">
                {(activeAsset.totalBytes / 1024).toFixed(1)} KB · {activeAsset.chunkCount} fragmentos (256 KB)
              </span>
            </div>

            <div className="font-mono bg-[#071624] border border-[#1d3f5e] rounded-lg px-3 py-2 text-emerald-300 break-all">
              <span className="text-slate-400 mr-2">RAÍZ MERKLE:</span>
              0x{activeAsset.merkleRoot}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <label className="text-slate-300 font-bold">
                Fragmento #
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, activeAsset.chunkCount - 1)}
                  value={selectedChunkIdx}
                  onChange={(e) => setSelectedChunkIdx(Number(e.target.value) || 0)}
                  className="ml-1.5 w-16 bg-[#123550] border border-[#35648c] rounded-lg px-2 py-1 text-white font-mono tabular-nums"
                />
              </label>

              <button
                type="button"
                onClick={() => handleVerifyChunkProof(false)}
                className="px-3 py-1.5 rounded-lg bg-[#123550] hover:bg-[#1a496e] border border-emerald-400/60 text-emerald-300 font-bold cursor-pointer"
              >
                Verificar Fragmento Intacto
              </button>

              <button
                type="button"
                onClick={() => handleVerifyChunkProof(true)}
                className="px-3 py-1.5 rounded-lg bg-[#123550] hover:bg-red-950/60 border border-red-400/60 text-red-300 font-bold cursor-pointer"
              >
                Simular Alteración de 1 Bit
              </button>
            </div>

            {proofStatus !== 'idle' && (
              <div
                className={`p-2.5 rounded-lg border font-mono text-xs flex items-start gap-2 ${
                  proofStatus === 'valid'
                    ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-300'
                    : 'bg-red-950/40 border-red-500/60 text-red-300'
                }`}
              >
                {proofStatus === 'valid' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div>
                  {proofStatus === 'valid'
                    ? `PRUEBA MERKLE VÁLIDA (${proofSteps.length} pasos log2): El fragmento #${selectedChunkIdx} pertenece exactamente a la raíz inmutable.`
                    : `ALTERACIÓN DETECTADA (${tamperTest ? '1 bit invertido' : 'hash inválido'}): La ruta Merkle de ${proofSteps.length} niveles rechazó el fragmento.`}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Section 2: Royalty Split Rules */}
      <section className="space-y-3 pb-4 border-b border-[#254e70]">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#F8B133] uppercase">
            <Coins className="w-4 h-4 shrink-0" />
            <span>2. Regla Determinista de Reparto por Emisión</span>
          </div>
          <span className="text-xs font-mono text-emerald-300 font-bold tabular-nums">
            Acumulado: USD ${totalGrossUsd.toFixed(4)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <label className="bg-[#0b2236] border border-[#2a547a] rounded-xl p-2.5 flex flex-col gap-1">
            <span className="text-slate-300 font-bold">Tarifa USD / min</span>
            <input
              type="number"
              step="0.5"
              min="0"
              value={splitConfig.ratePerMinuteUsd}
              onChange={(e) => handleUpdateSplit('ratePerMinuteUsd', Number(e.target.value))}
              className="bg-[#123550] border border-[#35648c] rounded-lg px-2 py-1 text-white font-mono font-bold tabular-nums"
            />
          </label>
          <label className="bg-[#0b2236] border border-[#2a547a] rounded-xl p-2.5 flex flex-col gap-1">
            <span className="text-slate-300 font-bold">Creador (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              value={splitConfig.creatorPct}
              onChange={(e) => handleUpdateSplit('creatorPct', Number(e.target.value))}
              className="bg-[#123550] border border-[#35648c] rounded-lg px-2 py-1 text-white font-mono font-bold tabular-nums"
            />
          </label>
          <label className="bg-[#0b2236] border border-[#2a547a] rounded-xl p-2.5 flex flex-col gap-1">
            <span className="text-slate-300 font-bold">Patrocinador (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              value={splitConfig.sponsorPct}
              onChange={(e) => handleUpdateSplit('sponsorPct', Number(e.target.value))}
              className="bg-[#123550] border border-[#35648c] rounded-lg px-2 py-1 text-white font-mono font-bold tabular-nums"
            />
          </label>
          <label className="bg-[#0b2236] border border-[#2a547a] rounded-xl p-2.5 flex flex-col gap-1">
            <span className="text-slate-300 font-bold">Estación (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              value={splitConfig.stationPct}
              onChange={(e) => handleUpdateSplit('stationPct', Number(e.target.value))}
              className="bg-[#123550] border border-[#35648c] rounded-lg px-2 py-1 text-white font-mono font-bold tabular-nums"
            />
          </label>
        </div>
      </section>

      {/* Section 3: Signed On-Air Receipts Table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-extrabold text-white uppercase">
            <Layers className="w-4 h-4 text-[#F8B133] shrink-0" />
            <span>3. Recibos de Emisión Firmados ({receipts.length})</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleVerifyAllReceipts}
              disabled={receipts.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verificar Firmas ECDSA</span>
            </button>
            {receipts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearEmissionReceipts();
                  setReceipts([]);
                  setVerifiedMap({});
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0b2236] hover:bg-red-950/60 border border-[#35648c] text-slate-300 text-xs font-bold cursor-pointer"
                title="Limpiar historial local de recibos"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {receipts.length === 0 ? (
          <div className="bg-[#0b2236] border border-[#2a547a] rounded-xl p-4 text-xs text-slate-300">
            Cada segmento que salga al aire en PGM por más de 2 segundos sella automáticamente aquí su recibo criptográfico firmado con ECDSA P-256 al conmutar o finalizar.
          </div>
        ) : (
          <div className="overflow-x-auto bg-[#0b2236] border border-[#2a547a] rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#254e70] text-slate-300 uppercase">
                  <th className="py-2.5 px-3 font-bold">Emisión</th>
                  <th className="py-2.5 px-2 font-bold text-right">Duración</th>
                  <th className="py-2.5 px-2 font-bold text-right">Creador</th>
                  <th className="py-2.5 px-2 font-bold text-right">Sponsor</th>
                  <th className="py-2.5 px-2 font-bold text-right">Total</th>
                  <th className="py-2.5 px-3 font-bold text-right">Firma ECDSA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a3e5c] font-mono tabular-nums">
                {receipts.slice(0, 12).map((r) => {
                  const status = verifiedMap[r.receiptId];
                  return (
                    <tr key={r.receiptId} className="hover:bg-[#123550]/60">
                      <td className="py-2 px-3 font-sans">
                        <div className="font-bold text-white truncate max-w-[180px]">{r.assetTitle}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {r.sourceBus.toUpperCase()} · {r.merkleRoot.slice(0, 10)}...
                        </div>
                      </td>
                      <td className="py-2 px-2 text-right text-slate-200">{r.durationSeconds}s</td>
                      <td className="py-2 px-2 text-right text-emerald-300">${r.creatorShareUsd.toFixed(3)}</td>
                      <td className="py-2 px-2 text-right text-slate-200">${r.sponsorShareUsd.toFixed(3)}</td>
                      <td className="py-2 px-2 text-right text-[#F8B133] font-bold">${r.grossValueUsd.toFixed(3)}</td>
                      <td className="py-2 px-3 text-right">
                        {status === true ? (
                          <span className="text-emerald-300 font-bold">VÁLIDA</span>
                        ) : status === false ? (
                          <span className="text-red-400 font-bold">INVÁLIDA</span>
                        ) : (
                          <span className="text-slate-400">{r.receiptId}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
