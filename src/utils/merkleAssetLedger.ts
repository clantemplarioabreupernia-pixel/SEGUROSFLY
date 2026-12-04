/**
 * Sovereign Broadcast Asset & Merkle Ledger
 * Genuine browser Web Crypto API (SHA-256 Merkle Trees + ECDSA P-256 Signatures)
 * Zero external API keys, zero AI calls, zero servers required.
 */

export interface MerkleTreeAsset {
  assetId: string;
  title: string;
  assetType: 'program' | 'commercial' | 'recipe';
  totalBytes: number;
  chunkSize: number;
  chunkCount: number;
  chunkHashes: string[];
  merkleRoot: string;
  createdAt: number;
  nodeFingerprint: string;
  signatureBase64: string;
}

export interface MerkleProofStep {
  siblingHash: string;
  position: 'left' | 'right';
}

export interface RoyaltySplitConfig {
  creatorPct: number;
  sponsorPct: number;
  stationPct: number;
  ratePerMinuteUsd: number;
}

export interface EmissionAssetReceipt {
  receiptId: string;
  assetTitle: string;
  sourceBus: string;
  merkleRoot: string;
  sponsor: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  grossValueUsd: number;
  creatorShareUsd: number;
  sponsorShareUsd: number;
  stationShareUsd: number;
  nodeFingerprint: string;
  signatureBase64: string;
  publicKeyJwk: JsonWebKey;
}

export interface GenerativeBroadcastRecipe {
  schema: 'segurosfly-recipe-v1';
  createdAt: number;
  recipeBytes: number;
  cauchyA: number;
  cauchyB: number;
  cauchyGpuEnabled: boolean;
  lowerThird: {
    enabled: boolean;
    title: string;
    subtitle: string;
    location: string;
    priceTag?: string;
    whatsapp?: string;
    productBadge?: string;
  };
  activeTickers: string[];
  activeAssetMerkleRoot: string;
  merkleRoot: string;
  signatureBase64: string;
  publicKeyJwk: JsonWebKey;
}

const KEY_STORAGE = 'segurosfly_ecdsa_p256_keypair_v1';
const ASSETS_STORAGE = 'segurosfly_merkle_assets_v1';
const RECEIPTS_STORAGE = 'segurosfly_emission_receipts_v1';
const SPLIT_STORAGE = 'segurosfly_royalty_split_v1';

interface StoredKeyPair {
  privateJwk: JsonWebKey;
  publicJwk: JsonWebKey;
  fingerprint: string;
}

let cachedIdentity: {
  privateKey: CryptoKey;
  publicKey: CryptoKey;
  publicJwk: JsonWebKey;
  fingerprint: string;
} | null = null;

function bytesToHex(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let hex = '';
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function bytesToBase64(bytes: ArrayBuffer): string {
  const arr = new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) {
    bin += String.fromCharCode(arr[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function sha256Hex(data: BufferSource | string): Promise<string> {
  const bytes =
    typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToHex(digest);
}

export async function getOrCreateStationIdentity() {
  if (cachedIdentity) return cachedIdentity;

  try {
    const raw = localStorage.getItem(KEY_STORAGE);
    if (raw) {
      const parsed: StoredKeyPair = JSON.parse(raw);
      const privateKey = await crypto.subtle.importKey(
        'jwk',
        parsed.privateJwk,
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['sign']
      );
      const publicKey = await crypto.subtle.importKey(
        'jwk',
        parsed.publicJwk,
        { name: 'ECDSA', namedCurve: 'P-256' },
        true,
        ['verify']
      );
      cachedIdentity = {
        privateKey,
        publicKey,
        publicJwk: parsed.publicJwk,
        fingerprint: parsed.fingerprint,
      };
      return cachedIdentity;
    }
  } catch {
    // Generate fresh keypair if stored key is unreadable
  }

  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const privateJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  const publicJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  const pubHash = await sha256Hex(JSON.stringify(publicJwk));
  const fingerprint = `SF-${pubHash.slice(0, 12).toUpperCase()}`;

  try {
    localStorage.setItem(
      KEY_STORAGE,
      JSON.stringify({ privateJwk, publicJwk, fingerprint } satisfies StoredKeyPair)
    );
  } catch {
    // ignore storage quota errors
  }

  cachedIdentity = {
    privateKey: keyPair.privateKey,
    publicKey: keyPair.publicKey,
    publicJwk,
    fingerprint,
  };
  return cachedIdentity;
}

export async function signCanonicalPayload(payload: string): Promise<{
  signatureBase64: string;
  fingerprint: string;
  publicJwk: JsonWebKey;
}> {
  const identity = await getOrCreateStationIdentity();
  const data = new TextEncoder().encode(payload);
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: { name: 'SHA-256' } },
    identity.privateKey,
    data
  );
  return {
    signatureBase64: bytesToBase64(sig),
    fingerprint: identity.fingerprint,
    publicJwk: identity.publicJwk,
  };
}

export async function verifyCanonicalSignature(
  payload: string,
  signatureBase64: string,
  publicJwk: JsonWebKey
): Promise<boolean> {
  try {
    const publicKey = await crypto.subtle.importKey(
      'jwk',
      publicJwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
    const sigBytes = base64ToBytes(signatureBase64);
    const data = new TextEncoder().encode(payload);
    return await crypto.subtle.verify(
      { name: 'ECDSA', hash: { name: 'SHA-256' } },
      publicKey,
      sigBytes.buffer as ArrayBuffer,
      data
    );
  } catch {
    return false;
  }
}

export async function computeMerkleRootFromHashes(hashes: string[]): Promise<string> {
  if (hashes.length === 0) {
    return sha256Hex('EMPTY_MERKLE_TREE');
  }
  let level = [...hashes];
  while (level.length > 1) {
    const nextLevel: string[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = i + 1 < level.length ? level[i + 1] : left;
      nextLevel.push(await sha256Hex(`${left}:${right}`));
    }
    level = nextLevel;
  }
  return level[0];
}

export async function buildMerkleProof(
  leafHashes: string[],
  targetIndex: number
): Promise<MerkleProofStep[]> {
  if (targetIndex < 0 || targetIndex >= leafHashes.length) return [];
  const proof: MerkleProofStep[] = [];
  let level = [...leafHashes];
  let idx = targetIndex;

  while (level.length > 1) {
    const isRightNode = idx % 2 === 1;
    const siblingIdx = isRightNode ? idx - 1 : idx + 1;
    const siblingHash = siblingIdx < level.length ? level[siblingIdx] : level[idx];

    proof.push({
      siblingHash,
      position: isRightNode ? 'left' : 'right',
    });

    const nextLevel: string[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = i + 1 < level.length ? level[i + 1] : left;
      nextLevel.push(await sha256Hex(`${left}:${right}`));
    }
    level = nextLevel;
    idx = Math.floor(idx / 2);
  }

  return proof;
}

export async function verifyMerkleProof(
  leafHash: string,
  proof: MerkleProofStep[],
  expectedRoot: string
): Promise<boolean> {
  let current = leafHash;
  for (const step of proof) {
    current =
      step.position === 'left'
        ? await sha256Hex(`${step.siblingHash}:${current}`)
        : await sha256Hex(`${current}:${step.siblingHash}`);
  }
  return current === expectedRoot;
}

/**
 * Hashes an actual media resource (local Blob URL or binary buffer) into 256 KB SHA-256 chunks
 * and computes its Merkle Root + ECDSA P-256 signature.
 */
export async function tokenizeMediaAssetWithMerkle(params: {
  assetId: string;
  title: string;
  assetType: 'program' | 'commercial' | 'recipe';
  sourceUrl: string;
  chunkSize?: number;
}): Promise<MerkleTreeAsset> {
  const chunkSize = params.chunkSize ?? 256 * 1024;
  let buffer: ArrayBuffer;

  if (params.sourceUrl.startsWith('blob:') || params.sourceUrl.startsWith('http')) {
    const res = await fetch(params.sourceUrl);
    if (!res.ok) {
      throw new Error(`No se pudo leer el flujo binario (${res.status})`);
    }
    buffer = await res.arrayBuffer();
  } else {
    buffer = new TextEncoder().encode(params.sourceUrl).buffer;
  }

  const totalBytes = buffer.byteLength;
  const chunkHashes: string[] = [];

  if (totalBytes === 0) {
    chunkHashes.push(await sha256Hex('ZERO_BYTE_MEDIA'));
  } else {
    for (let offset = 0; offset < totalBytes; offset += chunkSize) {
      const slice = buffer.slice(offset, Math.min(totalBytes, offset + chunkSize));
      chunkHashes.push(await sha256Hex(slice));
    }
  }

  const merkleRoot = await computeMerkleRootFromHashes(chunkHashes);
  const createdAt = Date.now();
  const canonical = JSON.stringify({
    assetId: params.assetId,
    title: params.title,
    merkleRoot,
    totalBytes,
    chunkCount: chunkHashes.length,
    createdAt,
  });

  const signed = await signCanonicalPayload(canonical);

  const asset: MerkleTreeAsset = {
    assetId: params.assetId,
    title: params.title,
    assetType: params.assetType,
    totalBytes,
    chunkSize,
    chunkCount: chunkHashes.length,
    chunkHashes,
    merkleRoot,
    createdAt,
    nodeFingerprint: signed.fingerprint,
    signatureBase64: signed.signatureBase64,
  };

  saveMerkleAsset(asset);
  return asset;
}

export function loadMerkleAssets(): MerkleTreeAsset[] {
  try {
    const raw = localStorage.getItem(ASSETS_STORAGE);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMerkleAsset(asset: MerkleTreeAsset): MerkleTreeAsset[] {
  const existing = loadMerkleAssets().filter((a) => a.assetId !== asset.assetId);
  const next = [asset, ...existing].slice(0, 50);
  try {
    localStorage.setItem(ASSETS_STORAGE, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadRoyaltySplitConfig(): RoyaltySplitConfig {
  try {
    const raw = localStorage.getItem(SPLIT_STORAGE);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        creatorPct: Number(p.creatorPct ?? 50),
        sponsorPct: Number(p.sponsorPct ?? 30),
        stationPct: Number(p.stationPct ?? 20),
        ratePerMinuteUsd: Number(p.ratePerMinuteUsd ?? 12.0),
      };
    }
  } catch {
    // fallback default
  }
  return {
    creatorPct: 50,
    sponsorPct: 30,
    stationPct: 20,
    ratePerMinuteUsd: 12.0,
  };
}

export function saveRoyaltySplitConfig(cfg: RoyaltySplitConfig): void {
  try {
    localStorage.setItem(SPLIT_STORAGE, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function loadEmissionReceipts(): EmissionAssetReceipt[] {
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function createSignedEmissionReceipt(params: {
  assetTitle: string;
  sourceBus: string;
  merkleRoot?: string;
  sponsor?: string;
  startedAt: number;
  endedAt: number;
  split?: RoyaltySplitConfig;
}): Promise<EmissionAssetReceipt> {
  const split = params.split ?? loadRoyaltySplitConfig();
  const durationSeconds = Math.max(1, Math.round((params.endedAt - params.startedAt) / 1000));
  const grossValueUsd = Number(((durationSeconds / 60) * split.ratePerMinuteUsd).toFixed(4));
  const totalPct = split.creatorPct + split.sponsorPct + split.stationPct || 100;

  const creatorShareUsd = Number(((grossValueUsd * split.creatorPct) / totalPct).toFixed(4));
  const sponsorShareUsd = Number(((grossValueUsd * split.sponsorPct) / totalPct).toFixed(4));
  const stationShareUsd = Number(
    Math.max(0, grossValueUsd - creatorShareUsd - sponsorShareUsd).toFixed(4)
  );

  const merkleRoot =
    params.merkleRoot || (await sha256Hex(`${params.sourceBus}:${params.assetTitle}:${params.startedAt}`));

  const receiptId = `REC-${Date.now().toString(36).toUpperCase()}`;
  const canonical = canonicalReceiptString({
    receiptId,
    assetTitle: params.assetTitle,
    sourceBus: params.sourceBus,
    merkleRoot,
    sponsor: params.sponsor || 'SEGUROSFLY STUDIO',
    startedAt: params.startedAt,
    endedAt: params.endedAt,
    durationSeconds,
    grossValueUsd,
    creatorShareUsd,
    sponsorShareUsd,
    stationShareUsd,
  });

  const signed = await signCanonicalPayload(canonical);

  const receipt: EmissionAssetReceipt = {
    receiptId,
    assetTitle: params.assetTitle,
    sourceBus: params.sourceBus,
    merkleRoot,
    sponsor: params.sponsor || 'SEGUROSFLY STUDIO',
    startedAt: params.startedAt,
    endedAt: params.endedAt,
    durationSeconds,
    grossValueUsd,
    creatorShareUsd,
    sponsorShareUsd,
    stationShareUsd,
    nodeFingerprint: signed.fingerprint,
    signatureBase64: signed.signatureBase64,
    publicKeyJwk: signed.publicJwk,
  };

  const existing = loadEmissionReceipts();
  const updated = [receipt, ...existing].slice(0, 100);
  try {
    localStorage.setItem(RECEIPTS_STORAGE, JSON.stringify(updated));
  } catch {
    // ignore
  }

  return receipt;
}

export function canonicalReceiptString(r: {
  receiptId: string;
  assetTitle: string;
  sourceBus: string;
  merkleRoot: string;
  sponsor: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  grossValueUsd: number;
  creatorShareUsd: number;
  sponsorShareUsd: number;
  stationShareUsd: number;
}): string {
  return JSON.stringify({
    receiptId: r.receiptId,
    assetTitle: r.assetTitle,
    sourceBus: r.sourceBus,
    merkleRoot: r.merkleRoot,
    sponsor: r.sponsor,
    startedAt: r.startedAt,
    endedAt: r.endedAt,
    durationSeconds: r.durationSeconds,
    grossValueUsd: r.grossValueUsd,
    creatorShareUsd: r.creatorShareUsd,
    sponsorShareUsd: r.sponsorShareUsd,
    stationShareUsd: r.stationShareUsd,
  });
}

export async function verifyEmissionReceipt(receipt: EmissionAssetReceipt): Promise<boolean> {
  return verifyCanonicalSignature(
    canonicalReceiptString(receipt),
    receipt.signatureBase64,
    receipt.publicKeyJwk
  );
}

export function clearEmissionReceipts(): void {
  try {
    localStorage.removeItem(RECEIPTS_STORAGE);
  } catch {
    // ignore
  }
}

export async function buildSignedBroadcastRecipe(input: {
  cauchyA: number;
  cauchyB: number;
  cauchyGpuEnabled: boolean;
  lowerThird: GenerativeBroadcastRecipe['lowerThird'];
  activeTickers: string[];
  activeAssetMerkleRoot: string;
}): Promise<GenerativeBroadcastRecipe> {
  const createdAt = Date.now();
  const body = {
    schema: 'segurosfly-recipe-v1' as const,
    createdAt,
    cauchyA: input.cauchyA,
    cauchyB: input.cauchyB,
    cauchyGpuEnabled: input.cauchyGpuEnabled,
    lowerThird: input.lowerThird,
    activeTickers: input.activeTickers,
    activeAssetMerkleRoot: input.activeAssetMerkleRoot,
  };
  const bodyJson = JSON.stringify(body);
  const merkleRoot = await sha256Hex(bodyJson);
  const signed = await signCanonicalPayload(merkleRoot);
  const preliminary: GenerativeBroadcastRecipe = {
    ...body,
    recipeBytes: 0,
    merkleRoot,
    signatureBase64: signed.signatureBase64,
    publicKeyJwk: signed.publicJwk,
  };
  preliminary.recipeBytes = new TextEncoder().encode(JSON.stringify(preliminary)).byteLength;
  return preliminary;
}
