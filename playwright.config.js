import { defineConfig } from '@playwright/test';

const dev = process.env.LEX_TEST_DEV === '1';
const port = dev ? 5173 : 4173;
const baseURL = 'http://127.0.0.1:' + port;
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 1366, height: 920 },
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
      args: ['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'],
    } : {},
  },
  webServer: {
    command: dev ? 'npm run dev -- --port 5173 --strictPort' : 'node scripts/serve-dist.mjs',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30000,
  },
});
