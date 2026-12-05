import hlxSource from '../../helix/segurosfly_tv.hlx?raw';
import { auditInstructionSequence, GodelAuditResult } from './helixMathRuntime';

export interface HelixProgramManifest {
  sourceLines: number;
  opcodes: string[];
  godelAudit: GodelAuditResult;
}

export function loadAndAuditSegurosFlyHelixProgram(): HelixProgramManifest {
  const lines = hlxSource
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const opcodes = lines.map((line) => {
    const parts = line.split(/\s+/);
    // Si empieza con runa Unicode, el segundo token es el opcode; si no, el primero
    return parts.length > 1 && /[^\x00-\x7F]/.test(parts[0]) ? parts[1] : parts[0];
  });

  return {
    sourceLines: lines.length,
    opcodes,
    godelAudit: auditInstructionSequence(opcodes),
  };
}

export const SEGUROSFLY_HELIX_MANIFEST = loadAndAuditSegurosFlyHelixProgram();
