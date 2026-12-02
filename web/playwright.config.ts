import { defineConfig } from '@playwright/test';

const CHROME_PATH = process.env['CHROME_PATH'] || '/opt/app/.local/bin/chromium';
const BASE_URL = process.env['PLAYWRIGHT_BASE_URL'] || 'http://127.0.0.1:5173';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  webServer: [
    {
      command:
        'env TVASTAR_ENV=dev NODE_ENV=development HOST=127.0.0.1 PORT=3001 TVASTAR_AUTH_ORIGIN=http://127.0.0.1:5173 TVASTAR_ENABLE_DEV_AUTH=true DATABASE_URL=postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_dev NODE_OPTIONS=--max-old-space-size=768 node ../api/dist/main.js',
      url: 'http://127.0.0.1:3001/healthz',
      reuseExistingServer: true,
      timeout: 25_000,
    },
    {
      command: 'env NODE_OPTIONS=--max-old-space-size=768 npx vite preview --host 127.0.0.1 --port 5173 --strictPort',
      url: 'http://127.0.0.1:5173/login',
      reuseExistingServer: true,
      timeout: 25_000,
    },
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'off',
    launchOptions: {
      executablePath: CHROME_PATH,
      args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
    },
  },
});
