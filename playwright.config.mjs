import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['line'], ['html', { open: 'never' }]]
    : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{
    name: 'webkit-mobile-native',
    testMatch: ['santa-visit.spec.mjs', 'santa-intro.spec.mjs', 'mobile-native.spec.mjs', 'mobile-refinements.spec.mjs', 'launcher-layout.spec.mjs', 'header-navigation.spec.mjs', 'leaderboard-layout.spec.mjs', 'peru-flag.spec.mjs', 'mobile-control-visibility.spec.mjs', 'app-conventions.spec.mjs', 'nickname-choice.spec.mjs', 'territory-details.spec.mjs', 'landmark-photos.spec.mjs', 'compact-country-peek.spec.mjs', 'desktop-hunt.spec.mjs', 'mobile-hunt-input.spec.mjs', 'desktop-country-details.spec.mjs'],
    use: { ...devices['iPhone 13'] },
  }, {
    name: 'chromium',
    use: { ...devices['Desktop Chrome'] },
  }, {
    name: 'webkit-phone',
    // Include the focused deadline/no-repeat regression in the phone project.
    testMatch: ['seo.spec.mjs', 'result-progression.spec.mjs', 'game-progression.spec.mjs', 'game-unlocks.spec.mjs', 'owner-analytics.spec.mjs', 'daily-completed.spec.mjs', 'daily-share.spec.mjs', 'answer-feedback.spec.mjs', 'ad-breaks.spec.mjs', 'phone-game-viewport.spec.mjs', 'globe-drag.spec.mjs', 'landing-sound.spec.mjs', 'explorer-scroll-details.spec.mjs', 'leaderboard.spec.mjs', 'player-accounts.spec.mjs', 'home-play-settings.spec.mjs', 'hunt-layout.spec.mjs', 'email-signin.spec.mjs', 'account-deletion.spec.mjs', 'mobile-readiness.spec.mjs', 'shape-session.spec.mjs', 'hunt-session.spec.mjs'],
    use: { ...devices['iPhone 13'] },
  }],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
  },
});
