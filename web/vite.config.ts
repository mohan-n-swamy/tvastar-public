import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Bundle budget (`H3`): every emitted chunk must stay well under 250 KB gzipped
 * (target < 180 KB). Generated boards, route modules and vendor code are split into small,
 * independently cached chunks; route modules are lazy-loaded from `src/router.tsx`.
 */
const GENERATED_RE = /\/src\/generated\/([^/]+)\/([^/]+)$/;
const ROUTES_RE = /\/src\/routes\/([^/]+)\/[^/]+$/;

/** Slices whose generated boards are big enough to be split further (A–L / M–Z by file name). */
const SPLIT_ALPHA_SLICES: ReadonlySet<string> = new Set(['shell', 'settings', 'ch1', 'ch6']);

function generatedChunk(slice: string, file: string): string {
  const stem = file.replace(/\.[^.]+$/, '');
  const isDesk = /Desk$/.test(stem) || file.endsWith('Desk.tsx');
  const variant = isDesk ? 'desk' : 'mobile';
  if (SPLIT_ALPHA_SLICES.has(slice)) {
    const first = (stem.replace(/^(Ch\d|Master)/, '').charAt(0) || 'a').toLowerCase();
    return `gen-${slice}-${variant}-${first <= 'l' ? 'a' : 'b'}`;
  }
  return `gen-${slice}-${variant}`;
}

function manualChunks(rawId: string): string | undefined {
  const id = rawId.replace(/\\/g, '/');
  if (id.includes('/node_modules/')) {
    if (/\/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run)\//.test(id)) {
      return 'vendor-react';
    }
    return 'vendor';
  }
  const gen = GENERATED_RE.exec(id);
  if (gen && gen[1] !== undefined && gen[2] !== undefined) {
    return generatedChunk(gen[1], gen[2]);
  }
  const route = ROUTES_RE.exec(id);
  if (route && route[1] !== undefined) {
    return `route-${route[1]}`;
  }
  return undefined;
}

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 250,
    rollupOptions: {
      output: {
        manualChunks,
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:3001',
      '/healthz': 'http://127.0.0.1:3001',
      '/readyz': 'http://127.0.0.1:3001',
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:3001',
      '/healthz': 'http://127.0.0.1:3001',
      '/readyz': 'http://127.0.0.1:3001',
    },
  },
});
