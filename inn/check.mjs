// Exercise the linked pages with Chromium offline, including both ways to spend an acorn.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  for (const lamp of ['gold', 'rose']) {
    const mobile = lamp === 'rose';
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      hasTouch: mobile, isMobile: mobile, offline: true, reducedMotion: 'reduce'
    });
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('request', request => {
      if (/^https?:/.test(request.url())) failures.push(request.url());
    });
    const click = selector => mobile ? page.locator(selector).tap() : page.locator(selector).click();
    const action = name => click(`[data-act="${name}"]:visible`);
    const state = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('acorn-inn/pip-v1')));
    const balance = async expected => assert.equal(await page.locator('#purse').textContent(), String(expected));
    await page.goto(new URL('../Acorn-Inn.html', import.meta.url).href);
    await click('#rooms [data-id=off]');
    for (const choice of ['Acorn','Strawberry']) {
      await page.getByRole('button', {name: choice, exact:true}).click();
      assert.equal(await page.locator('#subject').textContent(), choice+' lamp');
      await page.locator('#plate').evaluate(img => img.decode());
    }
    await click('#inspect [data-close]');
    await click('header a.play');
    await action('invite');
    await action('help');
    await page.locator('canvas.ac-keeper').waitFor();
    await click('.ac-point');
    const first = 'Put away books & <pens>';
    for (const title of [first, 'Water the plants']) {
      await page.locator('#taskName').fill(title);
      await page.locator('#taskName').press('Enter');
    }
    await click('[data-act=check][data-index="1"]');
    await balance(1);
    // One player completes everything downstairs, the other saves a task for later.
    if (!mobile) {
      await click('#journal');
      await action('check');
      await balance(2);
    }
    await click('.ac-point');
    await page.locator('[data-act=lamps]').waitFor();
    await click('.ac-point');
    await click('[data-choice='+lamp+']');
    await action('buy');
    await action('offer');
    await page.reload();
    assert.equal((await state()).lamp,lamp);
    await balance(mobile ? 0 : 1);
    if (mobile) await action('done');
    await balance(1);
    await click('.ac-point');
    await action('sleep');
    await action('letter');
    await action('keep');
    assert.equal(await page.locator('.records div').first().textContent(), first);
    await action('read');
    for (let i=1; i<=3; i++) {
      assert.equal(await page.locator('#pageNumber').textContent(), 'Page '+i+' of 3');
      await page.locator('#story img').evaluate(img => img.decode());
      await action('next');
    }
    if (mobile) {
      await action('continueHotel');
      for (let n=3; n<=5; n++) {
        await click('#journal');
        await page.locator('[data-act=starter]').first().tap();
        await click('#popup [data-act=finishErrand]');
      }
      await action('visit');
      await click('.ac-point');
      await action('wear');
      await page.reload();
      await balance(1);
      const hotel = await page.evaluate(() => JSON.parse(localStorage.getItem('acorn-inn/hotel-v1')));
      assert.equal(hotel.total,5);
      assert.equal(hotel.worn,'bakery');
      await action('menu');
    }
    await action('again');
    await action('restart');
    assert.deepEqual(await state(), {scene:'porch', lamp:'off', tasks:[]});
    assert.deepEqual(failures, []);
    console.log(lamp, 'passed');
    await page.close();
  }
} finally {
  await browser.close();
}
