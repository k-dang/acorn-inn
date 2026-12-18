// Run after building both the current game and the design canvas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const wings = JSON.parse(readFileSync(new URL('../../web/data/wings.json', import.meta.url), 'utf8'));
const game = new URL('../../dist/Little-Acorn-Inn.html', import.meta.url).href;
const browser = await chromium.launch({
  args: process.platform === 'win32'
    ? ['--use-angle=d3d11', '--enable-gpu']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
});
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
    await page.goto(new URL('../../dist/Acorn-Inn.html', import.meta.url).href);
    // All references must work offline, including those only visible in the inspector.
    await page.locator('#paper img, #thumbs img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
    const roomIds = await page.locator('.roomPair [data-id], #destinations [data-id]')
      .evaluateAll(buttons => buttons.map(b => b.dataset.id));
    assert.deepEqual(roomIds, ['lobby', 'attic', ...wings.map(w => w.id)]);
    await click('#anchor [data-id=grounds]');
    await page.locator('#inspect[open] #plate').evaluate(img => img.decode());
    assert.equal(await page.locator('#inspect a.play').evaluate(a => a.href), game);
    const options = page.locator('#options');
    for (const label of ['Art target', 'Day one', '5 tasks', '20 tasks']) {
      await options.getByRole('button', {name: label, exact: true}).click();
      assert.equal(await options.locator('[aria-pressed=true]').textContent(), label);
      await page.locator('#plate').evaluate(img => img.decode());
    }
    await click('#inspect [data-close]');
    await click('#loop [data-id=motivation]');
    await options.getByRole('button', {name: 'Tasks', exact: true}).click();
    assert.equal(await page.locator('#status').textContent(), 'Current build');
    await click('#inspect [data-close]');
    await click('#future [data-id=friends]');
    for (const label of ['Decor', 'Collections', 'Seasons', 'Free play', 'Time away']) {
      await options.getByRole('button', {name: label, exact: true}).click();
      assert.match(await page.locator('#status').textContent(), /^Proposed/);
      await page.locator('#plate').evaluate(img => img.decode());
    }
    await click('#inspect [data-close]');
    await click('#rooms [data-id=off]');
    for (const choice of ['Acorn','Strawberry']) {
      await page.locator('#options').getByRole('button', {name: choice, exact:true}).click();
      assert.equal(await page.locator('#subject').textContent(), choice+' lamp');
      await page.locator('#plate').evaluate(img => img.decode());
    }
    await click('#inspect [data-close]');
    const next = 'nav [data-jump=later]';
    if (await page.locator(next).isVisible()) await click(next);
    else await page.locator('.jump select:visible').selectOption('later');
    assert.equal(await page.locator(next).getAttribute('aria-pressed'), 'true');
    await click('#later [data-id=testphone]');
    assert.equal(await page.locator('#status').textContent(), 'Proposed');
    await click('#inspect [data-close]');
    await click('header a.play');
    await page.waitForURL(game);
    await page.locator('#hud nav [data-act=quests]').waitFor();
    await page.locator('#splash').waitFor({state: 'detached'});
    assert.deepEqual(failures, []);

    // The original two-task stay is preserved as a separate prototype.
    await page.goto(new URL('../../dist/First-Stay.html', import.meta.url).href);
    const action = name => click(`[data-act="${name}"]:visible`);
    const state = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('acorn-inn/pip-v1')));
    const balance = async expected => assert.equal(await page.locator('#purse').textContent(), String(expected));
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
    console.log(mobile ? 'Mobile' : 'Desktop', 'canvas, game launch and prototype stay passed:', lamp);
    await page.close();
  }
} finally {
  await browser.close();
}
