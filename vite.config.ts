import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => ({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'copy-assets-and-sw',
      apply: 'build',
      closeBundle(error?: Error): void {
        if (error) return;
        const distDir = path.resolve(import.meta.dirname, 'dist');
        const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
        if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
          fs.cpSync(srcAssets, path.resolve(distDir, 'src/assets'), {recursive: true, force: true});
        }
        const devDist = path.resolve(import.meta.dirname, 'dev-dist');
        if (fs.existsSync(distDir) && fs.existsSync(devDist)) {
          fs.cpSync(devDist, distDir, {recursive: true, force: true});
        }
      },
    },
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, '.') } },
}));
