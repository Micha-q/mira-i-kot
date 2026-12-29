import { defineConfig } from '@playwright/test';

const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const phone = { viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 1 };

export default defineConfig({
  testDir: 'tests/e2e', testMatch: '*.e2e.ts', globalSetup: './tests/e2e/setup.ts',
  timeout: 420_000, workers: 1, retries: 0, reporter: [['list']], outputDir: 'test-results',
  use: { baseURL: 'http://localhost:4173/mira-i-kot/', serviceWorkers: 'allow' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173/mira-i-kot/', reuseExistingServer: true, timeout: 60_000 },
  projects: [
    { name: 'chromium-iphone', use: { browserName: 'chromium', ...phone, launchOptions: { args: gl } } },
    { name: 'chromium-ipad', use: { browserName: 'chromium', viewport: { width: 1180, height: 820 }, hasTouch: true, deviceScaleFactor: 1, launchOptions: { args: gl } }, grep: /@ui/ },
    ...(process.env.E2E_WEBKIT ? [{ name: 'webkit-iphone', use: { browserName: 'webkit' as const, ...phone } }] : []),
  ],
});
