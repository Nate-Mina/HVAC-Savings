import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

function resolvePasswordHash(mode: string): string {
  const env = loadEnv(mode, process.cwd(), '');
  const raw = (process.env.VITE_ACCESS_PASSWORD_HASH || env.VITE_ACCESS_PASSWORD_HASH || '').trim();
  if (!raw) {
    return '';
  }
  // If already a 64-char SHA-256 hex digest, use as-is; otherwise hash it at build time
  // so a plaintext secret is never embedded into the client bundle.
  if (/^[0-9a-f]{64}$/i.test(raw)) {
    return raw.toLowerCase();
  }
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export default defineConfig(({mode}) => {
  const passwordHash = resolvePasswordHash(mode);

  return {
    define: {
      'import.meta.env.VITE_ACCESS_PASSWORD_HASH': JSON.stringify(passwordHash),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle Angular libraries at boot so lazy discovery
    // with HMR disabled cannot split modules across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: [
        '@angular/compiler',
        '@angular/core',
        '@angular/common',
        '@angular/platform-browser',
        'rxjs',
      ],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
