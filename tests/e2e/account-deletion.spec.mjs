import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const viewports = [{ width: 320, height: 568 }, { width: 844, height: 390 }];

for (const language of ['en', 'fr', 'es']) for (const viewport of viewports) {
  test(`${language} ${viewport.width}: deletion requires confirmation, retries safely, and preserves another player`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await sampleAccount(page, { language });
    await page.goto('/');
    await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
    await page.evaluate(() => {
      const own = GeoWarsProfiles.active();
      localStorage.setItem(GeoWarsProfiles.storageKey('geowars-learning', own), JSON.stringify({ 124: { seen: 4 } }));
      const other = GeoWarsProfiles.create('Other player', '', false);
      localStorage.setItem(GeoWarsProfiles.storageKey('geowars-stats', other), JSON.stringify({ totalScore: 99 }));
      GeoWarsProfiles.select(own.id);
      window.__deletionProfileIds = { own: own.id, other: other.id };
    });
    await page.locator('#atlas-utility-menu > summary').click();
    await page.locator('#btn-delete-account').click();
    const dialog = page.locator('#account-deletion-dialog');
    const submit = page.locator('#account-deletion-submit');
    const translate = text => page.evaluate(text => EarthlingI18n.text(text), text);
    await expect(dialog).toHaveAccessibleName(await translate('Delete your account'));
    await expect(submit).toBeDisabled();
    await page.locator('#account-deletion-email').fill('someone-else@example.test');
    await expect(submit).toBeDisabled();
    await page.locator('#account-deletion-cancel').click();
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(() => sessionStorage.getItem('__test-account-deletions'))).toBeNull();

    await page.locator('#atlas-utility-menu > summary').click();
    await page.locator('#btn-delete-account').click();
    await page.locator('#account-deletion-email').fill('parent@example.test');
    await page.evaluate(() => { window.__accountDeletionFail = true; });
    await submit.click();
    await expect(page.locator('#account-deletion-status')).toHaveText(await translate('Could not delete your account. Please retry or contact support.'));
    await expect(submit).toBeEnabled();
    expect(await page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.screenshot({ path: `test-results/account-deletion-${language}-${viewport.width}.png` });
    const ids = await page.evaluate(() => window.__deletionProfileIds);
    await page.evaluate(() => { window.__accountDeletionFail = false; });
    await submit.click();
    await expect(page.locator('#account-deletion-status')).toHaveText(await translate('Your account and associated data have been deleted.'));
    await expect(page.locator('#account-deletion-done')).toBeFocused();
    expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('__test-account-deletions')))).toEqual([
      { confirmation_email: 'parent@example.test' }, { confirmation_email: 'parent@example.test' }
    ]);
    await Promise.all([page.waitForEvent('load'), page.locator('#account-deletion-done').click()]);
    await expect(page).toHaveURL('http://127.0.0.1:4173/');
    await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(false);
    expect(await page.evaluate(own => GeoWarsProfiles.list().some(profile => profile.id === own), ids.own)).toBe(false);
    expect(await page.evaluate(own => localStorage.getItem('geowars-learning:player:' + own), ids.own)).toBeNull();
    expect(await page.evaluate(other => JSON.parse(localStorage.getItem('geowars-stats:player:' + other)), ids.other)).toEqual({ totalScore: 99 });
  });

  test(`${language} ${viewport.width}: public deletion page resumes confirmation after email authentication`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await sampleAccount(page, { language, signedIn: false });
    await page.goto('/delete-account.html');
    await page.locator('a[href="/?account=delete"]').click();
    await expect(page.locator('#player-profile-modal')).toBeVisible();
    await expect(page.locator('#account-deletion-dialog')).toBeHidden();
    await page.locator('#player-profile-email').fill('parent@example.test');
    await page.locator('#btn-send-player-link').click();
    await page.locator('#player-email-code').fill('123456');
    await page.locator('#btn-verify-player-code').click();
    await expect(page.locator('#account-deletion-dialog')).toBeVisible();
    await expect(page.locator('#account-deletion-submit')).toBeDisabled();
    expect(await page.evaluate(() => sessionStorage.getItem('__test-account-deletions'))).toBeNull();
    await page.locator('#account-deletion-cancel').click();
    await expect(page.locator('#account-deletion-dialog')).toBeHidden();
  });
}
