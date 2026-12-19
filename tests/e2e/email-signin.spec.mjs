import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

for (const language of ['en', 'fr', 'es']) for (const viewport of [
  { width: 320, height: 568 }, { width: 844, height: 390 }
]) test(`${language} ${viewport.width}: email code errors, retry, and successful sign-in`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await sampleAccount(page, { language, signedIn: false });
  await page.goto('/');
  await page.locator('#atlas-utility-menu > summary').click();
  await page.locator('#btn-menu-signup').click();
  await expect(page.locator('#player-profile-title')).toHaveText(await page.evaluate(() => EarthlingI18n.text('Create free account')));
  const emailOptions = page.locator('#player-email-options');
  const translated = text => page.evaluate(text => EarthlingI18n.text(text), text);
  await expect(emailOptions.locator('h3')).toHaveText(await translated('Continue with email'));
  await expect(page.locator('#player-profile-email')).toBeVisible();
  await page.locator('#player-profile-email').fill('parent@example.test');
  await page.locator('#btn-send-player-link').click();
  await expect(page.locator('#player-email-code')).toBeFocused();
  await expect(emailOptions.locator('h3')).toHaveText(await translated('Check your email'));
  await expect(page.locator('#player-code-destination')).toHaveText('parent@example.test');
  await expect(page.locator('#player-signin-alternatives')).toBeHidden();
  await expect(page.locator('#player-profile-status')).toHaveText(await translated('Code sent. Check your inbox and spam folder.'));
  await expect(page.locator('#btn-resend-player-code')).toBeDisabled();
  expect(await page.evaluate(() => GeoWarsDB.isClaimed())).toBe(false);
  await page.locator('#player-email-code').fill('000000');
  await page.locator('#btn-verify-player-code').click();
  await expect(page.locator('#player-profile-status')).toHaveText(await translated('The code is incorrect or expired. Try again or request a new code.'));
  await expect(page.locator('#btn-verify-player-code')).toBeEnabled();
  expect(await page.evaluate(() => sessionStorage.getItem('email-sends'))).toBe('1');
  const card = page.locator('#player-profile-modal .profile-modal-card');
  expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: `test-results/email-code-${language}-${viewport.width}.png` });
  await page.locator('#player-email-code').fill('123456');
  await Promise.all([page.waitForEvent('load'), page.locator('#btn-verify-player-code').click()]);
  await expect(page.locator('#btn-header-google')).toBeHidden();
  expect(await page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
});

test('changing email or closing the chooser clears the code and retains the send cooldown', async ({ page }) => {
  await sampleAccount(page, { signedIn: false });
  await page.goto('/');
  await page.evaluate(() => {
    GeoWarsDB.sendPlayerEmailCode = async () => ({ success: true });
  });
  await page.evaluate(() => openPlayerModal());
  await page.locator('#player-profile-email').fill('parent@example.test');
  await page.locator('#btn-send-player-link').click();
  await page.locator('#player-email-code').fill('123456');
  await page.locator('#btn-change-player-email').click();
  await expect(page.locator('#player-profile-email')).toBeFocused();
  await expect(page.locator('#btn-send-player-link')).toBeDisabled();
  await expect(page.locator('#player-email-code')).toHaveValue('');
  await page.locator('#btn-close-player-modal').click();
  await page.evaluate(() => openPlayerModal());
  await expect(page.locator('#player-code-form')).toBeHidden();
});
