import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E configuration for evaluation runner & candidate authoring.
 * Respects PLAYWRIGHT_JSON_OUTPUT_FILE and evaluation BASE_URL / UI_BASE_URL.
 */
const jsonOutputFile = process.env.PLAYWRIGHT_JSON_OUTPUT_FILE;
const reporters: any[] = [['list']];
if (jsonOutputFile) {
  reporters.push(['json', { outputFile: jsonOutputFile }]);
} else {
  reporters.push(['json', { outputFile: 'playwright-report.json' }]);
}

const targetBaseUrl = process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:3000';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  reporter: reporters,
  use: {
    baseURL: targetBaseUrl,
    trace: 'off',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
