import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test('Santa laughs with real facial motion and looks toward the mouse only while the menu is open', async ({ page }) => {
  await sampleAccount(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.locator('#atlas-utility-menu > summary').click();
  const portrait = page.locator('.santa-portrait');
  await expect(portrait).toBeVisible();
  await expect(page.locator('#santa-account summary small')).toHaveText('Tell Santa the names of your kids');
  await expect(page.locator('.santa-account-icon')).not.toContainText('🎅');
  await expect(portrait).toHaveAttribute('focusable', 'false');
  await page.mouse.move(20, 400);
  await expect.poll(() => portrait.evaluate(el => parseFloat(el.style.getPropertyValue('--santa-eye-x')))).toBeLessThan(0);
  const center = await portrait.boundingBox();
  await page.mouse.move(1430, center.y + center.height / 2);
  await expect.poll(() => portrait.evaluate(el => parseFloat(el.style.getPropertyValue('--santa-eye-x')))).toBeGreaterThan(0);
  await expect.poll(() => portrait.evaluate(el => parseFloat(el.style.getPropertyValue('--santa-head-tilt')))).toBeGreaterThan(0);
  const laugh = await page.locator('.santa-portrait-mouth').evaluate(async el => {
    const animation = el.getAnimations()[0];
    const running = animation.playState;
    const duration = animation.effect.getTiming().duration;
    animation.pause();
    animation.currentTime = duration * .2;
    const closed = getComputedStyle(el).transform;
    animation.currentTime = duration * .66;
    const open = getComputedStyle(el).transform;
    animation.play();
    return { running, closed, open };
  });
  expect(laugh.running).toBe('running');
  expect(laugh.open).not.toBe(laugh.closed);
  await page.screenshot({ path: 'test-results/santa-portrait-desktop.png' });
  await page.locator('#btn-close-player-panel').click();
  await expect.poll(() => portrait.evaluate(el => el.style.getPropertyValue('--santa-eye-x'))).toBe('');
  await expect.poll(() => page.locator('.santa-portrait-mouth').evaluate(el => getComputedStyle(el).animationPlayState)).toBe('paused');
});

test('touch devices get the laughing idle and reduced motion keeps Santa still', async ({ page }) => {
  await sampleAccount(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.locator('#atlas-utility-menu > summary').click();
  const portrait = page.locator('.santa-portrait');
  await expect(portrait).toBeVisible();
  expect(await page.locator('.santa-portrait-mouth').evaluate(el => getComputedStyle(el).animationPlayState)).toBe('running');
  await portrait.dispatchEvent('pointermove', { pointerType: 'touch', clientX: 20, clientY: 20, bubbles: true });
  expect(await portrait.evaluate(el => el.style.getPropertyValue('--santa-eye-x'))).toBe('');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.locator('.santa-portrait-mouth').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  await page.mouse.move(10, 10);
  expect(await portrait.evaluate(el => el.style.getPropertyValue('--santa-head-tilt'))).toBe('');
  expect(await portrait.locator('.santa-portrait-turn').evaluate(el => getComputedStyle(el).transform)).toBe('none');
  expect(await page.locator('#santa-account').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/santa-portrait-phone.png' });
});
