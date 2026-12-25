import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const wings = JSON.parse(readFileSync(new URL('rooms.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({
  args: process.platform === 'win32'
    ? ['--use-angle=d3d11', '--enable-gpu']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
});
try {
  for (const mobile of [false, true]) {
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
    const options = page.locator('#options');
    for (const label of ['Art target', 'Day one', '5 tasks', '20 tasks']) {
      await options.getByRole('button', {name: label, exact: true}).click();
      assert.equal(await options.locator('[aria-pressed=true]').textContent(), label);
      await page.locator('#plate').evaluate(img => img.decode());
    }
    await click('#inspect [data-close]');
    await click('#loop [data-id=motivation]');
    await options.getByRole('button', {name: 'Tasks', exact: true}).click();
    assert.equal(await page.locator('#status').textContent(), 'Design snapshot');
    await click('#inspect [data-close]');
    await click('#future [data-id=friends]');
    for (const label of ['Decor', 'Collections', 'Gallery', 'Seasons', 'Islands', 'Time away']) {
      await options.getByRole('button', {name: label, exact: true}).click();
      assert.match(await page.locator('#status').textContent(), ['Seasons','Time away'].includes(label) ? /^Proposed/ : /^Playable$/);
      await page.locator('#plate').evaluate(img => img.decode());
    }
    await click('#inspect [data-close]');
    await click('#rooms [data-id=gold]');
    for (const choice of ['Acorn','Strawberry']) {
      await page.locator('#options').getByRole('button', {name: choice, exact:true}).click();
      assert.equal(await page.locator('#subject').textContent(), choice+' lamp');
      await page.locator('#plate').evaluate(img => img.decode());
    }
    await click('#inspect [data-close]');
    await click('[data-jump=residents]');
    for (const wing of wings) {
      await click('#cats [data-id=cat-'+wing.id+']');
      assert.equal(await page.locator('#subject').textContent(), wing.host);
      for (const [label, title] of [['Room', wing.name], ['Hat', wing.hat]]) {
        await options.getByRole('button', {name: label, exact: true}).click();
        assert.equal(await page.locator('#subject').textContent(), title);
      }
      await click('#inspect [data-close]');
    }
    await click('#fit');
    await click('[data-jump=wardrobe]');
    await click('#sets button:first-child');
    await options.getByRole('button', {name: 'Stargazer'}).click();
    assert.equal(await page.locator('#subject').textContent(), 'Stargazer');
    await click('#inspect [data-close]');
    await click('#fit');
    await click('[data-jump=later]');
    await click('#later [data-id=testphone]');
    assert.equal(await page.locator('#status').textContent(), 'Proposed');
    await click('#inspect [data-close]');

    const boardPosition = () => page.locator('#paper').evaluate(paper => paper.style.transform);
    const position = await boardPosition();
    await click('#board header .playLink');
    await page.locator('#playPage').waitFor();
    const gallery = page.locator('[data-play] img');
    assert.equal(await gallery.count(), 24);
    await gallery.evaluateAll(images => Promise.all(images.map(img => img.decode())));
    assert.ok(await page.locator('#playPage').evaluate(el => el.scrollWidth <= el.clientWidth && (el.clientWidth < 1040 || el.scrollHeight <= el.clientHeight)));
    await click('[data-play=tank]');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#photoTitle').textContent(), 'Earn the golden acorn');
    await page.keyboard.press('Escape');
    await click('[data-play=bay]');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#photoTitle').textContent(), 'Trace the sleeping cat');
    await click('[aria-label="Close screenshot"]');
    await click('#playPage .toBoard');
    await page.locator('#surface').waitFor();
    assert.equal(await boardPosition(), position);
    await click('#worlds');
    await page.keyboard.press('Escape');
    assert.equal(await boardPosition(), position);
    await click('#worlds');
    await click('#worldList a[href="#strawberry-meadow"]');
    await page.locator('#meadowPage').waitFor();
    assert.equal(new URL(page.url()).hash, '#strawberry-meadow');
    assert.equal(await page.locator('#surface').isVisible(), false);
    const shots = page.locator('.story button');
    assert.equal(await shots.count(), 51);
    await shots.locator('img').evaluateAll(images => Promise.all(images.map(img => {
      const photo = new Image();
      photo.src = img.src;
      return photo.decode();
    })));
    await click('[data-photo=photo-fable-jam]');
    assert.equal(await page.locator('#photoTitle').textContent(), 'Share jam with Fable');
    await click('[aria-label="Close screenshot"]');
    if (mobile) await page.locator('.contents select').selectOption({ label: 'Pick strawberries' });
    else await page.getByRole('button', { name: /Pick strawberries/ }).click();
    await page.locator('#chapters [aria-current]').filter({ hasText: 'Pick strawberries' }).waitFor({ state: 'attached' });
    await click('.story button:has-text("Pick straight from the plant")');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#photoTitle').textContent(), 'Lift the full basket');
    await page.keyboard.press('Escape');
    await click('.story button:has-text("Offer jam or paw buns")');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#photoTitle').textContent(), 'Clover spots the tiny paw pads');
    await page.keyboard.press('Escape');
    await click('.panorama');
    await page.locator('#meadowViewer img').evaluate(img => img.decode());
    await click('#meadowViewer img');
    assert.equal(await page.locator('#meadowViewer img').evaluate(img => img.clientWidth), 1440);
    await click('[aria-label="Next screenshot"]');
    assert.equal(await page.locator('#photoTitle').textContent(), 'One task to go');
    assert.equal(await page.getByRole('button', { name: 'Original size' }).getAttribute('aria-pressed'), 'false');
    await click('[aria-label="Close screenshot"]');
    await click('#meadowPage .toBoard');
    await page.locator('#surface').waitFor();
    assert.equal(await boardPosition(), position);
    assert.deepEqual(failures, []);
    console.log(mobile ? 'Mobile' : 'Desktop', 'canvas passed');
    await page.close();
  }
} finally {
  await browser.close();
}
