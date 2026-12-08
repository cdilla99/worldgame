import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const sizes = [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }];

for (const viewport of sizes) for (const language of ['en', 'fr', 'es']) test(`${language} ${viewport.width}: unchanged game masthead, Toronto metadata and playable navigation`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await sampleAccount(page, { signedIn: false, language });
  const violations = [];
  await page.addInitScript(() => {
    window.__seoViolations = [];
    document.addEventListener('securitypolicyviolation', event => window.__seoViolations.push({ directive: event.effectiveDirective, uri: event.blockedURI }));
  });
  await page.goto('/');
  await expect(page.locator('#btn-explorer-home')).toBeVisible();
  await expect(page.locator('#site-creator, #site-title')).toHaveCount(0);
  await expect(page).toHaveTitle(await page.evaluate(() => EarthlingI18n.text('Earthling Game by Collin Dillon')));
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Earthling Game.*earthlinggame.*Collin Dillon|Earthling Game.*Collin Dillon.*earthlinggame/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Toronto/);
  expect(await page.evaluate(() => JSON.parse(document.getElementById('earthling-structured-data').textContent)['@graph'][0].name)).toBe('Earthling Game');
  violations.push(...await page.evaluate(() => __seoViolations));
  expect(violations.filter(event => event.uri === 'inline')).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/seo-home-${language}-${viewport.width}.png` });
  await openLauncher(page);
  const current = page.locator('#btn-challenge-shapes');
  await expect(current).toBeVisible();
  await startLauncherGame(page, 'shapes');
  await expect(page.locator('#game')).toBeVisible();
  await page.evaluate(() => endGame());
  await expect(page.locator('#results')).toBeVisible();
  await expect(page.locator('#btn-again')).toBeVisible();
  await page.screenshot({ path: `test-results/seo-${language}-${viewport.width}.png` });
});

for (const language of ['en', 'fr', 'es']) test(`${language}: public about and privacy pages retain translated titles and creator identity`, async ({ page }) => {
  await sampleAccount(page, { signedIn: false, language });
  for (const path of ['about.html', 'privacy.html']) {
    await page.goto('/' + path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page).toHaveTitle(/Earthling Game.*Collin Dillon|Collin Dillon.*Earthling Game/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /earthlinggame/);
    if (path === 'about.html') {
      await expect(page).toHaveTitle(/Toronto/);
      await expect(page.locator('.about-creator')).toContainText('Collin Dillon');
      await expect(page.locator('.about-creator')).toContainText('Toronto');
      await expect(page.locator('#about-introduction')).toContainText('Toronto');
    }
  }
});
