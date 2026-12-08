import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { collectComponent } from '../../scripts/translation-coverage.mjs';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true });
const root = fileURLToPath(new URL('../..', import.meta.url));
const component = JSON.parse(readFileSync(new URL('../../scripts/translation-components.json', import.meta.url), 'utf8'))['santa-scroll'];
const english = [...new Set(collectComponent(root, component).map(entry => entry.text))];
const locales = {
  fr: {
    purpose: 'Ces prénoms apparaîtront sur la liste des enfants sages du père Noël au pôle Nord.',
    description: 'Dites au père Noël comment s’appellent vos enfants',
    title: 'La liste des enfants sages du père Noël', open: 'Ouvrir la liste des enfants sages du père Noël', place: 'Pôle Nord',
    input: 'Prénom ou surnom', add: 'Ajouter un prénom', save: 'Enregistrer les prénoms', remove: 'Retirer',
    duplicate: 'Chaque prénom ne doit être ajouté qu’une fois.',
    saved: 'Prénoms enregistrés. Retrouvez-les au pôle Nord.',
    saveError: 'Impossible d’enregistrer les prénoms. Réessayez.', loadError: 'Impossible de charger les prénoms. Réessayez.',
    region: 'Prénoms sur la liste des enfants sages du père Noël',
    naughtyTitle: 'La liste des enfants pas sages du père Noël', naughtyOpen: 'Ouvrir la liste des enfants pas sages du père Noël',
    more: 'Afficher plus de prénoms',
    fact: 'Saint Nicolas était évêque de Myre, dans l’actuelle Turquie, au quatrième siècle.'
  },
  es: {
    purpose: 'Estos nombres aparecerán en la lista de niños buenos de Papá Noel en el Polo Norte.',
    description: 'Dile a Papá Noel cómo se llaman tus hijos',
    title: 'La lista de niños buenos de Papá Noel', open: 'Abrir la lista de niños buenos de Papá Noel', place: 'Polo Norte',
    input: 'Nombre de pila o apodo', add: 'Añadir nombre', save: 'Guardar nombres', remove: 'Quitar',
    duplicate: 'Solo es necesario añadir cada nombre una vez.',
    saved: 'Nombres guardados. Encuéntralos en el Polo Norte.',
    saveError: 'No se pudieron guardar los nombres. Inténtalo de nuevo.', loadError: 'No se pudieron cargar los nombres. Inténtalo de nuevo.',
    region: 'Nombres en la lista de niños buenos de Papá Noel',
    naughtyTitle: 'La lista de traviesos de Papá Noel', naughtyOpen: 'Abrir la lista de traviesos de Papá Noel',
    more: 'Mostrar más nombres',
    fact: 'San Nicolás fue obispo de Mira, en la actual Turquía, durante el siglo IV.'
  }
};

async function expectLocalized(page, selector) {
  const untranslated = await page.locator(selector).evaluate((element, { english, unchanged }) => {
    const keys = new Set(english), ignored = new Set(unchanged), failures = [];
    const protectedSelector = '[translate="no"], [aria-hidden="true"], script, style';
    function inspect(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.parentElement.closest(protectedSelector) || !node.parentElement.checkVisibility()) return;
        const value = node.nodeValue.replace(/\s+/gu, ' ').trim();
        if (keys.has(value) && !ignored.has(value)) failures.push(value);
      } else if (node.nodeType === Node.ELEMENT_NODE && !node.closest(protectedSelector)) {
        if (node.checkVisibility()) for (const attr of ['aria-label', 'placeholder', 'title', 'alt']) {
          const value = node.getAttribute(attr);
          if (keys.has(value) && !ignored.has(value)) failures.push(`${attr}: ${value}`);
        }
        node.childNodes.forEach(inspect);
      }
    }
    inspect(element);
    return failures;
  }, { english, unchanged: component.unchanged });
  expect(untranslated, 'visible component text must not silently fall back to English').toEqual([]);
}

for (const [language, copy] of Object.entries(locales)) for (const viewport of [
  { width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }
]) {
  test(`${language} ${viewport.width}x${viewport.height}: Santa settings, errors, facts, and scroll stay translated`, async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await sampleAccount(page, { language });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', language === 'fr' ? 'fr-CA' : 'es');
    await expect(page.locator('#santa-scroll-names .santa-scroll-personal')).toHaveCount(2);
    await page.locator('#atlas-utility-menu > summary').click();
    await expect(page.locator('#santa-account summary strong')).toHaveText(copy.title);
    await expect(page.locator('#santa-account summary small')).toHaveText(copy.description);
    await page.locator('#santa-account > summary').click();
    await expect(page.locator('#santa-names-purpose')).toBeVisible();
    await expect(page.locator('#santa-names-purpose')).toHaveText(copy.purpose);
    const editor = page.locator('#santa-name-inputs input');
    await expect(editor.first()).toHaveAttribute('placeholder', copy.input);
    await expect(page.locator('#santa-add-name')).toHaveText(copy.add);
    await expect(page.locator('#santa-save-names')).toHaveText(copy.save);
    await expect(page.locator('.santa-name-row button').first()).toHaveText(copy.remove);
    await expect(editor.first()).toHaveValue('Zoë');
    await editor.first().fill('Noël');
    await page.locator('#santa-add-name').click();
    await editor.nth(2).fill('oliver');
    await page.locator('#santa-save-names').click();
    await expect(page.locator('#santa-account-status')).toHaveText(copy.duplicate);
    await editor.nth(2).fill('Free'); // Deliberately matches an English catalog key; a personal name must not translate.
    await page.evaluate(() => { window.__santaFailSave = true; });
    await page.locator('#santa-save-names').click();
    await expect(page.locator('#santa-account-status')).toHaveText(copy.saveError);
    await expect(editor.nth(2)).toHaveValue('Free');
    await page.evaluate(() => { window.__santaFailSave = false; });
    await page.locator('#santa-save-names').click();
    await expect(page.locator('#santa-account-status')).toHaveText(copy.saved);
    await expectLocalized(page, '#santa-account');
    expect(await page.locator('#santa-account').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: `test-results/santa-settings-${language}-${viewport.width}.png` });

    await page.locator('#santa-account > summary').click();
    await expect(page.locator('#santa-account')).toHaveJSProperty('open', false);
    await page.evaluate(() => { window.__santaFailLoad = true; });
    await page.locator('#santa-account > summary').click();
    await expect(page.locator('#santa-account-status')).toHaveText(copy.loadError);
    await expectLocalized(page, '#santa-account');
    await page.evaluate(() => { window.__santaFailLoad = false; });
    await page.locator('#santa-retry').click();
    await expect(page.locator('#santa-names-fields')).toBeEnabled();
    await page.locator('#btn-close-player-panel').click();
    await page.evaluate(() => window.GeoWars.activities.explore('globe'));
    await page.locator('.explorer-north-pole-marker').click();
    await expect(page.locator('#explorer-country-name')).toHaveText(copy.place);
    await expect(page.locator('#explorer-country-status')).not.toContainText('The geographic North Pole');
    await expect(page.locator('#explorer-workshop-facts')).toContainText(copy.fact);
    await expect(page.locator('#santa-scroll-reveal > summary')).toHaveText(new RegExp(copy.open));
    await page.locator('#santa-scroll-reveal > summary').click();
    await expect(page.locator('#santa-scroll-title')).toHaveText(copy.title);
    await expect(page.locator('.santa-scroll-window')).toHaveAttribute('aria-label', copy.region);
    await expect(page.locator('#santa-scroll-names .santa-scroll-personal bdi')).toHaveText(['Noël', 'Oliver', 'Free']);
    await page.locator('.santa-scroll').scrollIntoViewIfNeeded();
    await expectLocalized(page, '#explorer-santa-visit');
    expect(await page.locator('.santa-scroll').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/santa-scroll-${language}-${viewport.width}.png` });
    const more = page.locator('#santa-more-names');
    await expect(more).toHaveText(copy.more);
    const initialNames = await page.locator('#santa-scroll-names bdi').allTextContents();
    for (const added of [10, 20, 30]) {
      await more.click();
      await expect(page.locator('#santa-scroll-names li')).toHaveCount(initialNames.length + added);
      const currentNames = await page.locator('#santa-scroll-names bdi').allTextContents();
      expect(currentNames.slice(0, initialNames.length)).toEqual(initialNames);
      expect(new Set(currentNames).size).toBe(currentNames.length);
    }
    await expect(more).toBeHidden();
    await expect(page.locator('#santa-scroll-names li').nth(initialNames.length + 20)).toBeFocused();
    await expect(page.locator('#santa-scroll-names .santa-scroll-personal bdi')).toHaveText(['Noël', 'Oliver', 'Free']);
    await page.screenshot({ path: `test-results/santa-more-${language}-${viewport.width}.png` });
    const naughty = page.locator('#santa-naughty-reveal');
    await expect(naughty).toHaveJSProperty('open', false);
    await expect(naughty.locator('summary')).toHaveText(new RegExp(copy.naughtyOpen));
    await naughty.locator('summary').click();
    await expect(page.locator('#santa-naughty-title')).toHaveText(copy.naughtyTitle);
    await expect(naughty.locator('li')).toHaveText(['Amelia', 'Arjun', 'Chloe', 'Ethan', 'Justin', 'Liam', 'Mark', 'Maya', 'Noah', 'Olivia', 'Sofia', 'Zara']);
    await expect(page.locator('#santa-scroll-names bdi').filter({ hasText: /^Olivia$/ })).toHaveCount(0);
    await expectLocalized(page, '#santa-naughty-reveal');
    expect(await naughty.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await naughty.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/santa-naughty-${language}-${viewport.width}.png` });
    expect(pageErrors).toEqual([]);
  });
}

test('guests can reveal the additional names without an account', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await sampleAccount(page, { signedIn: false });
  await page.goto('/');
  await page.evaluate(() => window.GeoWars.activities.explore('globe'));
  await page.locator('.explorer-north-pole-marker').click();
  await page.locator('#santa-scroll-reveal > summary').click();
  const initial = await page.locator('#santa-scroll-names li').count();
  for (let batch = 1; batch <= 3; batch++) {
    await page.getByRole('button', { name: 'Show more names', exact: true }).click();
    await expect(page.locator('#santa-scroll-names li')).toHaveCount(initial + batch * 10);
  }
  await expect(page.locator('#santa-more-names')).toBeHidden();
  await expect(page.locator('#santa-scroll-names .santa-scroll-personal')).toHaveCount(0);
});
