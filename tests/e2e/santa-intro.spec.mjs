import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true });
const copies = {
  en: { title: "Santa's Nice List", open: 'Santa is here', hide: "Don't show again", later: 'Not now', error: 'Could not save your choice. Please retry.' },
  fr: { title: 'La liste des enfants sages du père Noël', open: 'Le père Noël est là', hide: 'Ne plus afficher', later: 'Pas maintenant', error: 'Impossible d’enregistrer votre choix. Réessayez.' },
  es: { title: 'La lista de niños buenos de Papá Noel', open: 'Papá Noel está aquí', hide: 'No volver a mostrar', later: 'Ahora no', error: 'No se pudo guardar tu elección. Inténtalo de nuevo.' }
};
const purposes = {
  en: "These names will appear on Santa's Nice List at the North Pole.",
  fr: 'Ces prénoms apparaîtront sur la liste des enfants sages du père Noël au pôle Nord.',
  es: 'Estos nombres aparecerán en la lista de niños buenos de Papá Noel en el Polo Norte.'
};
async function settled(page) {
  await page.evaluate(async () => {
    await window.GeoWarsDB.init();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
async function nextLogin(page) {
  await page.evaluate(() => window.__santaAuthChange('SIGNED_IN', { user: { ...window.__santaUser, last_sign_in_at: '2026-12-02T12:00:00Z' } }));
}

for (const language of ['en', 'fr', 'es']) for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(`${language} ${viewport.width}: sign-in introduction opens the Santa dashboard and does not repeat on refresh`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await sampleAccount(page, { language, introHidden: false });
    await page.goto('/');
    const dialog = page.locator('#santa-intro-dialog'), copy = copies[language];
    await expect(dialog).toBeVisible();
    await expect(page.locator('#santa-intro-title')).toHaveText(copy.title);
    await expect(page.locator('#santa-intro-description')).toHaveText(purposes[language]);
    await expect(page.locator('#santa-intro-open')).toHaveText(copy.open);
    await expect(page.locator('.santa-intro-choice')).toContainText(copy.hide);
    await expect(page.locator('#santa-intro-later')).toHaveText(copy.later);
    await expect(page.locator('#santa-intro-open')).toBeFocused();
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(page.locator('#santa-intro-open')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#santa-intro-hide')).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: `test-results/santa-intro-${language}-${viewport.width}.png` });
    await page.evaluate(() => window.__santaAuthChange('TOKEN_REFRESHED', { user: window.__santaUser }));
    await page.locator('#santa-intro-open').click();
    await expect(dialog).not.toBeVisible();
    await expect(page.locator('#atlas-utility-menu')).toHaveJSProperty('open', true);
    await expect(page.locator('#santa-account')).toHaveJSProperty('open', true);
    await expect(page.locator('#santa-name-inputs input').first()).toBeVisible();
    await page.reload(); await settled(page);
    await expect(dialog).not.toBeVisible();
    expect(await page.evaluate(() => window.__santaPreferenceCalls)).toEqual([]);
  });
}

test('Not now permits the next sign-in, and account opt-out is respected in another tab', async ({ page, context }) => {
  await sampleAccount(page, { introHidden: false }); await page.goto('/');
  const dialog = page.locator('#santa-intro-dialog');
  await expect(dialog).toBeVisible();
  await page.locator('#santa-intro-later').click();
  await expect(dialog).not.toBeVisible();
  await nextLogin(page); await expect(dialog).toBeVisible();
  await page.locator('#santa-intro-hide').check();
  await page.locator('#santa-intro-later').click();
  await expect(dialog).not.toBeVisible();
  expect(await page.evaluate(() => window.__santaPreferenceCalls.includes('set_santa_intro_preference'))).toBe(true);
  const other = await context.newPage();
  await sampleAccount(other, { introHidden: false }); await other.goto('/'); await settled(other);
  await expect(other.locator('#santa-intro-dialog')).not.toBeVisible();
  expect(await other.evaluate(() => window.__santaPreferenceCalls)).toEqual(['get_santa_intro_preference']);
  await other.close();
});

for (const language of ['fr', 'es']) {
  test(`${language}: failed opt-out stays actionable; Escape saves the retried choice`, async ({ page }) => {
    await sampleAccount(page, { introHidden: false, language }); await page.goto('/');
    const dialog = page.locator('#santa-intro-dialog');
    await expect(dialog).toBeVisible();
    await page.locator('#santa-intro-hide').check();
    await page.evaluate(() => { window.__santaFailPreference = true; });
    await page.locator('#santa-intro-open').click();
    await expect(page.locator('#santa-intro-status')).toHaveText(copies[language].error);
    await expect(dialog).toBeVisible();
    await expect(page.locator('#santa-intro-hide')).toBeChecked();
    await expect(page.locator('#santa-intro-open')).toBeEnabled();
    await page.evaluate(() => { window.__santaFailPreference = false; });
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('__santa-test-intro-hidden'))).toBe('true');
  });
}

test('guests are not prompted and never read account preferences', async ({ page }) => {
  await sampleAccount(page, { introHidden: false, signedIn: false }); await page.goto('/'); await settled(page);
  await expect(page.locator('#santa-intro-dialog')).not.toBeVisible();
  expect(await page.evaluate(() => window.__santaPreferenceCalls)).toEqual([]);
});

test('a response arriving after sign-out cannot show the introduction', async ({ page }) => {
  await sampleAccount(page, { introHidden: false });
  await page.addInitScript(() => { window.__santaHoldPreference = true; });
  await page.goto('/');
  await page.waitForFunction(() => typeof window.__santaReleasePreference === 'function');
  await page.evaluate(() => window.__santaAuthChange('SIGNED_OUT', null));
  await page.evaluate(() => window.__santaReleasePreference()); await settled(page);
  await expect(page.locator('#santa-intro-dialog')).not.toBeVisible();
});

test('the introduction waits for another modal to close', async ({ page }) => {
  await sampleAccount(page, { introHidden: false });
  await page.addInitScript(() => { window.__santaHoldPreference = true; });
  await page.goto('/');
  await page.waitForFunction(() => typeof window.__santaReleasePreference === 'function');
  await page.evaluate(() => { document.getElementById('privacy-dialog').showModal(); window.__santaReleasePreference(); });
  await settled(page);
  await expect(page.locator('#santa-intro-dialog')).not.toBeVisible();
  await page.evaluate(() => document.getElementById('privacy-dialog').close());
  await expect(page.locator('#santa-intro-dialog')).toBeVisible();
  await page.locator('#santa-intro-hide').check();
  await page.evaluate(() => document.getElementById('privacy-dialog').showModal());
  await expect(page.locator('#santa-intro-dialog')).not.toBeVisible();
  await page.evaluate(() => document.getElementById('privacy-dialog').close());
  await expect(page.locator('#santa-intro-dialog')).toBeVisible();
  await expect(page.locator('#santa-intro-hide')).toBeChecked();
});

test('a completed Google sign-in reloads into the Santa introduction', async ({ page }) => {
  await sampleAccount(page, { signedIn: false, introHidden: false });
  await page.addInitScript(() => {
    let config;
    window.google = { accounts: { id: {
      initialize(value) { config = value; },
      renderButton(container, options) {
        const button = document.createElement('button'); button.textContent = 'Continue with Google';
        button.addEventListener('click', () => { options.click_listener(); config.callback({ credential: 'sample-token', state: options.state }); });
        container.append(button);
      }
    } } };
  });
  await page.goto('/');
  await page.locator('#atlas-utility-menu > summary').click();
  await page.locator('#btn-menu-signin').click();
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('button', { name: 'Continue with Google', exact: true }).click()
  ]);
  await expect(page.locator('#santa-intro-dialog')).toBeVisible();
  expect(await page.evaluate(() => window.GeoWarsDB.isClaimed())).toBe(true);
});
