import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'test/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://127.0.0.1:4173', launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined } },
  webServer: { command: 'bun scripts/serve.js', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
});
