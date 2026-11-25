import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce', hasTouch: true });
test.beforeEach(async ({ page }) => { await page.route(/^https:\/\//, route => route.abort()); });

async function completedDaily(page, { native = 'success', clipboard = 'success', canShare = true } = {}) {
  await page.addInitScript(({ native, clipboard, canShare }) => {
    window.shareRequests = [];
    window.copyRequests = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: native === 'missing' ? undefined : async data => {
      shareRequests.push(data);
      if (native === 'cancel') throw new DOMException('Cancelled', 'AbortError');
      if (native === 'failure') throw new DOMException('Unavailable', 'NotAllowedError');
      if (native === 'pending') await new Promise(resolve => { window.finishShare = resolve; });
    } });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => canShare });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: clipboard === 'missing' ? undefined : {
      async writeText(text) {
        copyRequests.push(text);
        if (clipboard === 'denied') throw new DOMException('Blocked', 'NotAllowedError');
      }
    } });
  }, { native, clipboard, canShare });
  await page.goto('/#daily');
  await expect(page.locator('#worldle-screen')).toBeVisible();
  const answer = await page.evaluate(() => GeoWarsDailyWorldle.getDailyGame(countryCards).target.name);
  await page.locator('#worldle-guess-input').fill(answer);
  await page.locator('#worldle-guess-submit').click();
  await expect(page.locator('#worldle-modal')).toBeVisible();
  return answer;
}

test('native Share receives the spoiler-free result and public link once', async ({ page }) => {
  const answer = await completedDaily(page);
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.locator('#btn-worldle-share')).toBeEnabled();
  const requests = await page.evaluate(() => shareRequests);
  expect(requests).toHaveLength(1);
  expect(requests[0].text).toMatch(/EARTHLING Daily #\d+ 1\/6/);
  expect(requests[0].text).not.toContain(answer);
  expect(requests[0].url).toBe('https://earthlinggame.netlify.app/#daily');
  expect(await page.evaluate(() => copyRequests)).toEqual([]);
});

test('cancelling native Share quietly returns to the result', async ({ page }) => {
  await completedDaily(page, { native: 'cancel' });
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.locator('#btn-worldle-share')).toBeEnabled();
  await expect(page.locator('#worldle-share-status')).toBeEmpty();
  expect(await page.evaluate(() => copyRequests)).toEqual([]);
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toBeVisible();
});

test('a failed native Share offers Copy result on a fresh tap', async ({ page }) => {
  await completedDaily(page, { native: 'failure' });
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  const copy = page.getByRole('button', { name: 'Copy result', exact: true });
  await expect(copy).toBeVisible();
  await expect(page.locator('#worldle-share-status')).toHaveText("Couldn't share. Tap Copy result.");
  expect(await page.evaluate(() => copyRequests)).toEqual([]);
  await copy.click();
  await expect(page.locator('#worldle-share-status')).toHaveText('Result copied. Paste it into a message.');
  expect(await page.evaluate(() => copyRequests.length)).toBe(1);
  expect(await page.evaluate(() => copyRequests[0])).toMatch(/\n\nhttps:\/\/earthlinggame\.netlify\.app\/#daily$/);
});

for (const options of [{ native: 'missing' }, { canShare: false }]) {
  test(`Copy result is offered when native sharing is ${options.native || 'unsupported'}`, async ({ page }) => {
    await completedDaily(page, options);
    await page.getByRole('button', { name: 'Copy result', exact: true }).click();
    await expect(page.locator('#worldle-share-status')).toContainText('Result copied.');
    expect(await page.evaluate(() => shareRequests)).toEqual([]);
    expect(await page.evaluate(() => copyRequests.length)).toBe(1);
  });
}

for (const [viewport, clipboard] of [[{ width: 320, height: 568 }, 'denied'], [{ width: 844, height: 390 }, 'missing']]) {
  test(`${viewport.width}: manual copying stays usable when clipboard access is ${clipboard}`, async ({ page, browserName }) => {
    await page.setViewportSize(viewport);
    await completedDaily(page, { native: 'missing', clipboard });
    await page.getByRole('button', { name: 'Copy result', exact: true }).click();
    const text = page.getByRole('textbox', { name: 'Result to copy' });
    await expect(text).toBeVisible();
    await expect(text).toBeFocused();
    await expect(text).toHaveValue(/EARTHLING Daily #[\s\S]*https:\/\/earthlinggame\.netlify\.app\/#daily/);
    await expect(page.locator('#worldle-share-status')).toContainText("Couldn't copy automatically.");
    expect(await text.evaluate(el => el.selectionStart === 0 && el.selectionEnd === el.value.length)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/daily-share-${browserName}-${viewport.width}.png` });
    await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.locator('#worldle-modal')).toBeHidden();
    await expect(page.locator('#btn-worldle-stats')).toBeFocused();
  });
}

test('a pending native Share cannot open a second share request', async ({ page }) => {
  await completedDaily(page, { native: 'pending' });
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.locator('#btn-worldle-share')).toBeDisabled();
  await page.locator('#btn-worldle-share').dispatchEvent('click');
  expect(await page.evaluate(() => shareRequests.length)).toBe(1);
  await page.evaluate(() => finishShare());
  await expect(page.locator('#btn-worldle-share')).toBeEnabled();
});
