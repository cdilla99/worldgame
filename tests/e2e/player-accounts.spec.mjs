import { test, expect } from '@playwright/test';

test.use({ hasTouch: true, reducedMotion: 'reduce' });

async function chooser(page, intent = 'sign-in') {
  await page.locator('#atlas-utility-menu > summary').click();
  await page.locator(intent === 'sign-up' ? '#btn-menu-signup' : '#btn-menu-signin').click();
  await expect(page.locator('#player-profile-modal')).toBeVisible();
  await expect(page.locator('#local-player-form')).toBeHidden();
}

async function mockGoogle(page, { rejected = false } = {}) {
  await page.route(/^https:\/\//, route => route.abort());
  await page.route('https://accounts.google.com/gsi/client', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.google = { accounts: { id: {
      initialize(config) { window.__googleConfig = config; sessionStorage.setItem('google-button-nonce', config.nonce); },
      renderButton(container, options) {
        (window.__googleButtons ||= []).push(options);
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = 'Continue with Google';
        button.style.cssText = 'height:44px;max-width:100%;width:' + options.width + 'px;background:white;color:#1f1f1f;border:1px solid #747775;border-radius:4px;font:14px Arial';
        button.addEventListener('click', () => { options.click_listener(); window.__googleConfig.callback({ credential: 'mock-google-id-token', state: options.state }); });
        container.append(button);
      }
    } } };`
  }));
  await page.addInitScript(({ rejected }) => {
    const user = { id: '11111111-1111-4111-8111-111111111111', email: 'ada@example.test', is_anonymous: false };
    window.__rejectGoogle = rejected;
    window.supabase = { createClient: () => ({
      auth: {
        onAuthStateChange(callback) { window.__authChange=callback; }, getSession: async () => ({ data: { session: sessionStorage.getItem('google-verified') ? { user } : null } }),
        signInAnonymously: async () => ({ error: { message: 'disabled' } }),
        signInWithOAuth: async () => { throw new Error('Redirect OAuth must not be used'); },
        signInWithIdToken: async args => {
          sessionStorage.setItem('google-request', JSON.stringify(args));
          if (window.__rejectGoogle) return { error: { message: 'Token rejected' } };
          sessionStorage.setItem('google-verified', 'true');
          return { data: { user, session: { user } } };
        },
        signOut: async () => { sessionStorage.removeItem('google-verified'); window.__authChange('SIGNED_OUT', null); return { error: null }; }
      },
      rpc: async (name, args) => {
        const calls = JSON.parse(sessionStorage.getItem('account-calls') || '[]');
        calls.push(name); sessionStorage.setItem('account-calls', JSON.stringify(calls));
        return name === 'sync_player_progress' ? { data: { learning: args.incoming_learning, daily: args.incoming_daily } } : { data: null };
      },
      from: () => ({ select() { return this; }, eq() { return this; }, single: async () => ({ data: { display_name: 'Ada', games_played: 0 } }) })
    }) };
  }, { rejected });
}


for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(viewport.width + ': account menu opens signup and sign-in without hidden legacy controls', async ({ page }) => {
    await page.setViewportSize(viewport);
    await mockGoogle(page);
    await page.goto('/');
    for (const [intent, heading] of [['sign-up', 'Create free account'], ['sign-in', 'Sign in']]) {
      await chooser(page, intent);
      await expect(page.locator('#player-profile-title')).toHaveText(heading);
      await expect(page.locator('#player-profile-email')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Continue with Google', exact: true })).toBeVisible();
      for (const selector of ['#chooser-current-card', '#player-switch-options', '#player-google-title']) await expect(page.locator(selector)).toBeHidden();
      await expect(page.locator('#btn-header-google')).toBeHidden();
      expect(await page.locator('#player-profile-modal .profile-modal-card').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      await page.locator('#btn-close-player-modal').click();
      await expect(page.locator('#atlas-utility-menu > summary')).toBeFocused();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(viewport.width + ': Google sign-in links the selected nickname, syncs progress, and restores it after reload', async ({ page }) => {
    await page.setViewportSize(viewport);
    await mockGoogle(page);
    await page.goto('/');
    // Existing device profiles are a compatibility input, not a signup step.
    await page.evaluate(async () => {
      await GeoWarsDB.init();
      GeoWarsProfiles.create('Ada', '', false);
      GeoWarsLearning.record(124, true);
      await GeoWarsDB.saveGameSession({ mode: 'practice', score: 100, correct: 1, total: 1, bestStreak: 1 });
      await renderPlayerContext();
    });
    await chooser(page);
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Continue with Google', exact: true }).click()]);
    await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
    await expect(page.locator('.player-menu-name')).toHaveText('Ada');
    const request = await page.evaluate(() => JSON.parse(sessionStorage.getItem('google-request')));
    expect(request.provider).toBe('google');
    expect(request.token).toBe('mock-google-id-token');
    expect(request.nonce).toMatch(/^[a-f0-9]{64}$/);
    const hash = await page.evaluate(async nonce => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))), value => value.toString(16).padStart(2, '0')).join(''), request.nonce);
    expect(await page.evaluate(() => sessionStorage.getItem('google-button-nonce'))).toBe(hash);
    expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('account-calls')).includes('sync_player_progress'))).toBe(true);
    expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('account-calls')).includes('save_player_game'))).toBe(true);
    await page.reload();
    await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
    await expect(page.locator('.player-menu-name')).toHaveText('Ada');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem(GeoWarsProfiles.storageKey('geowars-learning')))['124'].seen)).toBe(1);
    await page.locator('#atlas-utility-menu > summary').click();
    await expect(page.locator('#player-account-signup')).toBeHidden();
    await expect(page.locator('#btn-delete-account')).toBeVisible();
    await Promise.all([page.waitForEvent('load'), page.locator('#btn-choose-player').click()]);
    await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(false);
    await page.locator('#atlas-utility-menu > summary').click();
    await expect(page.locator('#btn-menu-signup')).toBeVisible();
    await expect(page.locator('#btn-delete-account')).toBeHidden();
  });
}

test('existing offline profiles retain separate progress and cancellation leaves their data untouched', async ({ page }) => {
  await mockGoogle(page);
  await page.goto('/');
  const ids = await page.evaluate(async () => {
    await GeoWarsDB.init();
    localStorage.setItem('geowars-stats', JSON.stringify({ played: 3 }));
    const ada = GeoWarsProfiles.create('Ada', '', true);
    const ben = GeoWarsProfiles.create('Ben', '', false);
    await GeoWarsDB.switchLocalPlayer(ada.id);
    return { ada: ada.id, ben: ben.id };
  });
  expect(await page.evaluate(async () => (await GeoWarsDB.getStats()).played)).toBe(3);
  await chooser(page);
  await page.locator('#player-profile-email').fill('unverified@example.test');
  await page.locator('#btn-close-player-modal').click();
  expect(await page.evaluate(() => GeoWarsProfiles.active().id)).toBe(ids.ada);
  await page.evaluate(id => GeoWarsDB.switchLocalPlayer(id), ids.ben);
  expect(await page.evaluate(async () => (await GeoWarsDB.getStats()).played)).toBe(0);
  await page.evaluate(id => GeoWarsDB.switchLocalPlayer(id), ids.ada);
  expect(await page.evaluate(async () => (await GeoWarsDB.getStats()).played)).toBe(3);
  expect(await page.evaluate(() => sessionStorage.getItem('google-request'))).toBeNull();
});

test('Google provider errors keep the device profile intact and allow retry', async ({ page }) => {
  await mockGoogle(page, { rejected: true });
  await page.goto('/');
  await chooser(page);
  const google = page.getByRole('button', { name: 'Continue with Google' });
  await google.click();
  await expect(page.locator('#player-google-status')).toContainText('Your device profile is safe');
  await expect(google).toBeEnabled();
  expect(await page.evaluate(() => GeoWarsDB.isClaimed())).toBe(false);
  await page.evaluate(() => { window.__rejectGoogle = false; });
  await google.click();
  await page.waitForFunction(() => window.GeoWarsDB?.isClaimed() === true);
});

test('closing the chooser ignores unsolicited or late Google credentials', async ({ page }) => {
  await mockGoogle(page);
  await page.goto('/');
  await chooser(page);
  await expect(page.getByRole('button', { name: 'Continue with Google', exact: true })).toBeVisible();
  await expect(page.locator('#btn-player-google')).toBeHidden();
  await page.evaluate(() => window.__googleConfig.callback({ credential: 'unsolicited-token' }));
  expect(await page.evaluate(() => sessionStorage.getItem('google-request'))).toBeNull();
  await page.locator('#btn-close-player-modal').click();
  await page.evaluate(() => window.__googleConfig.callback({ credential: 'late-token' }));
  expect(await page.evaluate(() => sessionStorage.getItem('google-request'))).toBeNull();
  expect(await page.evaluate(() => GeoWarsDB.isClaimed())).toBe(false);
});

test('a blocked Google script can be retried without redirecting or losing a nickname', async ({ page }) => {
  await mockGoogle(page);
  await page.route('https://accounts.google.com/gsi/client', route => route.abort());
  await page.goto('/');
  await chooser(page);
  await expect(page.locator('#player-google-status')).toContainText('could not load');
  await expect(page.getByRole('button', { name: 'Retry Google sign-in' })).toBeEnabled();
  await expect(page.locator('#player-google-button')).toBeEmpty();
  expect(await page.evaluate(() => sessionStorage.getItem('google-request'))).toBeNull();
  await page.unroute('https://accounts.google.com/gsi/client');
  await page.route('https://accounts.google.com/gsi/client', route => route.fulfill({ contentType: 'application/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(c){const b=document.createElement("button");b.textContent="Continue with Google";c.append(b)}}}};' }));
  await page.getByRole('button', { name: 'Retry Google sign-in' }).click();
  await expect(page.getByRole('button', { name: 'Continue with Google', exact: true })).toBeVisible();
  await expect(page.locator('#btn-player-google')).toBeHidden();
  expect(await page.evaluate(() => GeoWarsDB.isClaimed())).toBe(false);
});

test('a late response from an earlier chooser cannot complete a new sign-in attempt', async ({ page }) => {
  await mockGoogle(page);
  await page.goto('/');
  await chooser(page);
  await expect(page.getByRole('button', { name: 'Continue with Google', exact: true })).toBeVisible();
  await page.evaluate(() => window.__googleButtons.at(-1).click_listener());
  await page.locator('#btn-close-player-modal').click();
  await chooser(page);
  await expect.poll(() => page.evaluate(() => window.__googleButtons.length)).toBe(2);
  await page.evaluate(async () => {
    window.__googleButtons.at(-1).click_listener();
    await window.__googleConfig.callback({ credential: 'stale-token', state: window.__googleButtons[0].state });
  });
  expect(await page.evaluate(() => sessionStorage.getItem('google-request'))).toBeNull();
  await page.evaluate(() => window.__googleConfig.callback({ credential: 'mock-google-id-token', state: window.__googleButtons.at(-1).state }));
  await page.waitForFunction(() => window.GeoWarsDB?.isClaimed() === true);
});
