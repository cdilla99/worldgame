import {test,expect} from '@playwright/test';
const photo=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
test.use({isMobile:true,hasTouch:true,reducedMotion:'reduce'});
const response=image=>({query:{pages:{1:{title:'Nile',thumbnail:{source:image},fullurl:'https://en.wikipedia.org/wiki/Nile'}}}});
async function openDetails(page){
  await page.goto('/');
  await page.evaluate(()=>GeoWars.activities.explore('globe'));
  await page.evaluate(()=>GeoWars.explorer.selectCountry(countryCards.find(c=>c.name==='Egypt').id));
  await page.locator('#country-sheet-toggle:visible, #explorer-more-details > summary:visible').click();
  // The stable facts list follows the reserved image area even if the placeholder
  // disappears while the local fixture image is loading.
  await page.locator('#explorer-more-details .explorer-more-facts').scrollIntoViewIfNeeded();
}
test.beforeEach(async({page})=>{await page.route(/^https:\/\//,r=>r.abort());});
for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
  for(const host of ['thumb.wikimedia.org','upload.wikimedia.org']){
    test(`${viewport.width}: ${host} photos load under the deployed security policy`,async({page})=>{
      await page.setViewportSize(viewport);
      const url=`https://${host}/test-fixtures/nile.png`;
      await page.route('https://en.wikipedia.org/**',r=>r.fulfill({json:response(url)}));
      await page.route(url,r=>r.fulfill({contentType:'image/png',body:photo}));
      await openDetails(page);
      await expect(page.locator('#explorer-landmark-media')).toBeVisible();
      await expect(page.locator('#explorer-landmark-placeholder')).toBeHidden();
      expect(await page.locator('#explorer-landmark-media-image').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
      await expect(page.locator('#explorer-landmark-learn-more')).toHaveAttribute('href','https://en.wikipedia.org/wiki/Nile');
    });
  }
}
test('a failed thumbnail retries another candidate',async({page})=>{
  let requests=0;
  await page.route('https://en.wikipedia.org/**',r=>r.fulfill({json:response(`https://thumb.wikimedia.org/test-fixtures/${requests++?'good':'broken'}.png`)}));
  await page.route('https://thumb.wikimedia.org/test-fixtures/broken.png',r=>r.abort());
  await page.route('https://thumb.wikimedia.org/test-fixtures/good.png',r=>r.fulfill({contentType:'image/png',body:photo}));
  await openDetails(page);
  await expect(page.locator('#explorer-landmark-media')).toBeVisible();
  await expect(page.locator('#explorer-landmark-media-image')).toHaveAttribute('src',/good\.png$/);
});
test('lookalike image hosts remain rejected and unavailable photos retain a useful link',async({page})=>{
  let untrustedRequests=0;
  await page.route('https://en.wikipedia.org/**',r=>r.fulfill({json:response('https://thumb.wikimedia.org.evil.example/nile.png')}));
  await page.route('https://thumb.wikimedia.org.evil.example/**',r=>{untrustedRequests++;return r.abort();});
  await openDetails(page);
  await expect(page.locator('#explorer-landmark-status')).toContainText('Photo unavailable');
  await expect(page.locator('#explorer-landmark-placeholder-link')).toHaveAttribute('href',/^https:\/\/en\.wikipedia\.org\//);
  await expect(page.locator('#explorer-landmark-media')).toBeHidden();
  expect(untrustedRequests).toBe(0);
});
