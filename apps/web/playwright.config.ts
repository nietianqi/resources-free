import { defineConfig, devices } from '@playwright/test';

// Uses the Edge that ships with Windows, so no browser download is needed. CI installs Chromium.
const channel = process.env.PW_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : undefined);
const port = Number(process.env.PW_PORT ?? 4329);

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 4,
  fullyParallel: true,
  use: { baseURL: `http://127.0.0.1:${port}`, channel, trace: 'off', locale: 'en-US', timezoneId: 'UTC' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel } },
  ],
  // Tests run against the built site: run "pnpm build" first.
  globalSetup: './e2e/preview.ts',
});
