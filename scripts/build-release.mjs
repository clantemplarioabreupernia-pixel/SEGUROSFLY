import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const releaseDir = path.join(rootDir, 'release', 'SEGUROSFLY-TV-PRODUCCION');

const requiredEntries = [
  'dist',
  'public',
  'INICIAR_SEGUROSFLY_TV.bat',
  'INICIAR_SEGUROSFLY_TV.sh',
  'package.json',
  '.env.example',
  'Dockerfile',
  'docker-compose.yml',
  'Caddyfile',
  'WHITEPAPER_TECNICO_SEGUROSFLY_TV.md',
];

fs.rmSync(releaseDir, { recursive: true, force: true });
fs.mkdirSync(releaseDir, { recursive: true });
fs.mkdirSync(path.join(releaseDir, 'data'), { recursive: true });
fs.mkdirSync(path.join(releaseDir, 'logs'), { recursive: true });

for (const entry of requiredEntries) {
  const src = path.join(rootDir, entry);
  const dest = path.join(releaseDir, entry);
  if (!fs.existsSync(src)) {
    console.error(`[ERROR] Falta el archivo/carpeta requerido: ${entry}`);
    process.exit(1);
  }
  fs.cpSync(src, dest, { recursive: true, force: true });
}

try {
  fs.chmodSync(path.join(releaseDir, 'INICIAR_SEGUROSFLY_TV.sh'), 0o755);
} catch {
  // ignore on Windows filesystems
}

console.log(`[SEGUROSFLY TV] Paquete comercial completo generado en:\n  ${releaseDir}`);
console.log('Nota: dist/server.cjs incluye Express empaquetado (sin necesidad de copiar node_modules).');
