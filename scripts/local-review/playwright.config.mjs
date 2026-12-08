import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '../../tests/local-review',
  fullyParallel: true,
  timeout: 90000,
  expect: { timeout: 30000 },
  workers: 2,
  retries: 0,
  reporter: 'list',
  outputDir: '../../test-results/local-review',
  use: { reducedMotion: 'reduce', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], hasTouch: true } },
    { name: 'webkit', use: { ...devices['iPhone 13'] } }
  ]
});
