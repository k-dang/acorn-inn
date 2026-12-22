// Test service worker installation on a disposable loopback origin, then
// shut down that origin before the player opens a single quest.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const bundle = new URL('../../dist/Acorn-Inn-Web/', import.meta.url)
const output = resolve(import.meta.dir, '../../dist/verification', new Date().toISOString().replaceAll(':', '-'))
mkdirSync(output, { recursive: true })
console.log('Evidence', output)
const types = {
  html: 'text/html; charset=utf-8',
  js: 'application/javascript',
  css: 'text/css',
  glb: 'model/gltf-binary',
  webp: 'image/webp',
  woff2: 'font/woff2',
  png: 'image/png',
  webmanifest: 'application/manifest+json',
}
const assets = readdirSync(new URL('assets/', bundle)).map(name => 'assets/' + name)
const files = ['index.html', 'manifest.webmanifest', 'keeper-192.png', 'keeper-512.png', ...assets]
// First serve an older stylesheet, then upgrade to the actual release.
const css = assets.find(name => name.startsWith('assets/hud.'))
const previous = 'assets/hud.previous.css'
let upgrading = false
const downloads = []
const server = createServer((req, res) => {
  const name = req.url?.startsWith('/game/') ? req.url.slice(6) || 'index.html' : ''
  if (!files.includes(name) && name !== 'sw.js' && (upgrading || name !== previous)) {
    res.writeHead(404).end()
    return
  }
  let body = readFileSync(new URL(name === previous ? css : name, bundle))
  if (!upgrading) {
    if (name === previous) body = '/* old */\n' + body
    if (name === 'index.html' || name === 'sw.js') body = body.toString().replaceAll(css, previous)
    if (name === 'sw.js') body = body.replace('const cacheName = prefix +', "const cacheName = prefix + 'old-' +")
  } else if (name.startsWith('assets/')) downloads.push(name)
  res
    .writeHead(200, { 'Content-Type': types[name.split('.').pop()] })
    .end(body)
})
const browser = await chromium.launch({
  args:
    process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu'] : ['--enable-unsafe-swiftshader'],
})
const errors = []
const contexts = []
let current
async function openGame(name, options) {
  const context = await browser.newContext(options)
  contexts.push({ context, name })
  await context.tracing.start({ screenshots: true, snapshots: true })
  const page = await context.newPage()
  current = page
  page.on('pageerror', e => errors.push(e.message.slice(0, 200)))
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  return page
}
async function capture(name) {
  await current.screenshot({
    path: resolve(output, name + '.png'),
    animations: 'disabled',
    timeout: 10000,
  })
  console.log(name)
}
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const url = 'http://127.0.0.1:' + server.address().port + '/game/'
  const page = await openGame('mobile', {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const ctx = page.context()
  const tap = (selector) => page.locator(selector).tap()
  const hud = (id) => tap('#hud [data-act="' + id + '"]')
  const cmd = (id) => tap('#sheet [data-do="' + id + '"]')
  const panel = (id) => page.locator('#sheet[open][data-panel="' + id + '"]').waitFor()
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('acorn-inn/grounds-v1')))
  const ready = () => page.locator('#splash').waitFor({ state: 'detached' })
  await page.goto(url)
  await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  upgrading = true
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    await registration.update()
    const worker = registration.installing ?? registration.waiting
    while (worker.state === 'installing') {
      await new Promise(resolve => worker.addEventListener('statechange', resolve, { once: true }))
    }
    if (worker.state !== 'installed') throw new Error('Offline update failed')
  })
  assert.deepEqual(downloads, [css])
  await page.goto('about:blank')
  await page.goto(url)
  await ready()
  const cached = await page.evaluate(async () => {
    const names = await caches.keys()
    if (names.length !== 1) throw new Error('Stale release cache after upgrade')
    const cache = await caches.open(names[0])
    return (await cache.keys()).map(request => request.url)
  })
  assert.deepEqual(cached.sort(), files.map(name => url + (name === 'index.html' ? '' : name)).sort())
  console.log('Upgrade downloaded only', css, 'and cached all', files.length, 'files')
  const desktop = await openGame('desktop', {})
  await desktop.goto(url)
  await desktop.waitForFunction(() => navigator.serviceWorker.controller)
  await desktop.getByRole('button', { name: 'Skip' }).click()
  await desktop.goto('about:blank')
  current = page
  await new Promise((resolve) => {
    server.close(resolve)
    // Chromium can preconnect without sending a request on the spare socket.
    server.closeAllConnections()
  })
  await ctx.setOffline(true)
  const response = await page.reload()
  assert.ok(response.fromServiceWorker())
  assert.ok(await page.locator('link[rel=stylesheet]').evaluateAll((links, path) =>
    links.some(link => link.href.endsWith(path) && link.sheet), css))
  await ready()
  await panel('welcome')
  assert.equal(await stored(), null)
  await capture('00-welcome')
  await cmd('letter')
  await panel('letter')
  await page.locator('#sheet picture img').evaluate(img => img.decode())
  await capture('00-letter')
  await cmd('first-quest')
  assert.ok(await page.getByRole('radio', { name: 'Drink a glass of water' }).isChecked())
  await capture('00-first-quest')
  await page.getByText('Write my own quest').tap()
  await page.getByRole('textbox', { name: 'Task name' }).fill('Water the herbs')
  await tap('#sheet [type=submit]')
  const first = await stored()
  assert.deepEqual(first.tasks, [{ title: 'Water the herbs', daily: false }])
  assert.equal(first.total, 0)
  await page.reload()
  await ready()
  assert.equal(await page.locator('#sheet').isVisible(), false)
  assert.equal(await page.locator('.quest-copy strong').textContent(), first.tasks[0].title)
  await capture('01-offline')
  const focused = (selector) => page.locator(selector + ':focus').waitFor({ timeout: 3000 })
  await page.locator('[data-act=help]').press('Enter')
  await page.locator('#sheet .close').press('Enter')
  await focused('[data-act=help]')
  const outline = () => page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)
  assert.equal(await outline(), 'solid')
  await page.keyboard.press('?')
  await panel('help')
  await page.locator('.keyboard-help summary').press('Enter')
  await page.locator('[name=shortcuts]').uncheck()
  await page.keyboard.press('Escape')
  await page.keyboard.press('?')
  assert.equal(await page.locator('#sheet').isVisible(), false)
  await hud('help')
  await tap('.keyboard-help summary')
  await page.locator('[name=shortcuts]').check()
  await page.keyboard.press('Escape')
  const labelsButton = page.locator('[data-act=labels]')
  const initialLabels = await labelsButton.getAttribute('aria-pressed')
  await page.keyboard.press('l')
  assert.notEqual(await labelsButton.getAttribute('aria-pressed'), initialLabels)
  await page.keyboard.press('l')
  await hud('map')
  await tap('[data-go=inn]')
  await page.locator('[data-place=stairs]').waitFor()
  assert.equal(await page.locator('[data-place=fable]').count(), 0)
  await hud('finish')
  await panel('arrival')
  assert.equal((await stored()).total, 1)
  await page.locator('#sheet picture img').evaluate(img => img.decode())
  await capture('01-fable')
  await cmd('visit:lobby')
  await page.locator('[data-place=fable]').waitFor()
  assert.equal(await page.locator('[data-act=wallet] span').textContent(), '1')
  await tap('#hud nav [data-act=quests]')
  const taskName = page.getByRole('textbox', { name: 'Task name' })
  await taskName.pressSequentially('Lunch?')
  await taskName.press('Enter')
  await focused('[aria-label="Edit Lunch?"]')
  await page.keyboard.press('Enter')
  await focused('#task-name')
  await taskName.fill('Tea')
  await taskName.press('Enter')
  await focused('[aria-label="Edit Tea"]')
  await page.keyboard.press('Enter')
  await cmd('delete')
  await cmd('remove')
  await focused('#task-name')
  for (const title of ['Read <a> & "relax"', 'Tea', 'Make the bed', 'Call a friend']) {
    await page.locator('input[name=task]').fill(title)
    await tap('#sheet [type=submit]')
  }
  await tap('#sheet .close')
  assert.equal(await page.locator('.quest-copy strong').textContent(), 'Read <a> & "relax"')
  await capture('02-quests')
  for (let i = 2; i <= 5; i++) {
    await page.waitForTimeout(590)
    await hud('finish')
    assert.equal((await stored()).total, i)
    if (i === 2) {
      await tap('#hud nav [data-act=quests]')
      assert.match(await page.locator('#sheet').innerText(), /Strawberry Bakery · 2 \/ 5 tasks/)
      await tap('#sheet .close')
      await hud('inn')
      assert.match(await page.locator('#sheet').innerText(), /1 of 6 rooms open/)
      await cmd('stay')
      await cmd('book:0')
      await panel('book')
      await page.locator('#sheet .bookart').evaluate(img => img.decode())
      await capture('03-story')
      await tap('#sheet .close')
      await page.keyboard.press('Escape')
      await hud('map')
      await tap('[data-go=picnic]')
      await panel('picnic')
      await tap('#sheet .close')
      await hud('interact')
      await page.keyboard.press('Escape')
      await focused('[data-act=interact]')
      assert.equal(await outline(), 'none')
      await page.keyboard.press('ArrowLeft')
      assert.equal(await outline(), 'none')
      await page.keyboard.press('Tab')
      assert.equal(await outline(), 'solid')
      await hud('interact')
      await cmd('book:0')
      await tap('#sheet .close')
    }
  }
  await hud('map')
  await tap('[data-go=bakery]')
  await tap('[data-place=souvenir]')
  await panel('look')
  await cmd('wear:bakery')
  assert.equal((await stored()).wearing, 'bakery')
  await page.keyboard.down('ArrowDown')
  const outside = page.getByRole('button', { name: 'Go outside' })
  await outside.waitFor()
  await page.keyboard.up('ArrowDown')
  await outside.tap()
  const bakeryDoor = page.locator('#hud [data-act=interact]', { hasText: 'Strawberry Bakery' })
  await bakeryDoor.waitFor()
  await hud('map')
  await tap('[data-go=inn]')
  await tap('[data-place=desk]')
  await panel('inn')
  await cmd('stay')
  await cmd('lamp:rose')
  assert.equal(await page.locator('#hud [data-act=wallet] span').textContent(), '3')
  await cmd('book:0')
  await cmd('book:1')
  await cmd('book:2')
  await page.getByRole('button', { name: 'The end' }).tap()
  await page.keyboard.down('ArrowDown')
  await page.getByRole('button', { name: 'Return to lobby' }).waitFor()
  assert.match(await page.locator('canvas').getAttribute('aria-label'), /Fable’s attic/)
  assert.match(await page.locator('#location').textContent(), /Return to lobby/)
  await page.keyboard.up('ArrowDown')
  const labels = page.locator('#markers .indoor:visible')
  assert.deepEqual(await labels.evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label'))), [
    'Writing desk',
    'Fable',
  ])
  await page.getByRole('button', { name: 'Controls' }).tap()
  await panel('help')
  await page.getByRole('button', { name: 'Back to the game' }).tap()
  await page.getByRole('button', { name: 'Labels', pressed: true }).tap()
  await page.locator('[data-place=fable]').waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'Labels', pressed: false }).tap()
  await page.locator('[data-place=fable]').waitFor()
  await page.keyboard.press('e')
  await page.locator('[data-place=stairs]').waitFor()
  await tap('[data-place=stairs]')
  await panel('rooms')
  assert.match(await page.locator('#sheet').innerText(), /Seashell Baths · 5 \/ 8 tasks/)
  await tap('#sheet .close')
  await hud('map')
  await tap('[data-go=bakery]')
  await page.locator('.indoor[data-place=resident]').waitFor()
  assert.match(await page.locator('canvas').getAttribute('aria-label'), /Bakery/)
  await tap('.indoor[data-place=resident]')
  await panel('resident')
  assert.equal(await page.locator('#sheet h2').textContent(), 'Maple')
  await capture('04-maple')
  await cmd('look:bakery')
  await panel('look')
  await tap('#sheet .close')
  await page.keyboard.press('Escape')
  await bakeryDoor.waitFor()
  await hud('inn')
  await cmd('rooms')
  await cmd('visit:lobby')
  await page.locator('[data-place=stairs]').waitFor()
  // Tap the runner below the lobby rug in the phone viewport.
  await page.touchscreen.tap(195, 565)
  await page.getByRole('button', { name: 'Go outside' }).tap()
  assert.match(await page.locator('canvas').getAttribute('aria-label'), /Inn grounds/)
  await page.reload()
  await ready()
  const state = await stored()
  assert.equal(state.total, 5)
  assert.equal(state.lamp, 'rose')
  assert.equal(state.wearing, 'bakery')
  await hud('outfits')
  await cmd('look:rain')
  await cmd('wear:rain')
  assert.equal((await stored()).wearing, 'rain')
  await hud('outfits')
  await cmd('look:artist')
  assert.equal(await page.locator('[data-do="wear:artist"]').count(), 0)
  await tap('#sheet .close')
  await tap('#hud nav [data-act=quests]')
  await taskName.fill('Pack the picnic')
  await taskName.press('Enter')
  await focused('[aria-label="Edit Pack the picnic"]')
  await tap('#sheet .close')
  const progress = await stored()
  await page.reload()
  await ready()
  assert.equal(await page.locator('.quest-copy strong').innerText(), 'Pack the picnic')
  assert.deepEqual(await stored(), progress)
  await hud('profile')
  const summary = page.locator('#sheet .profile')
  assert.match(await summary.innerText(), /^5 tasks completed\s+1 acorn to spend\s+2 looks collected/)
  await capture('05-profile')
  await cmd('close')

  // Earn the trip in the same offline save, through the player's quest book.
  async function walkTo(id) {
    await hud('map')
    await tap('[data-go=' + id + ']')
  }
  async function earnThrough(total) {
    const before = await stored()
    await tap('#hud nav [data-act=quests]')
    for (let i = before.total + before.tasks.length + 1; i <= total; i++) {
      await taskName.fill('Tend plant ' + i)
      await taskName.press('Enter')
    }
    await tap('#sheet .close')
    for (let i = before.total; i < total; i++) {
      await page.waitForTimeout(590)
      await hud('finish')
    }
    assert.equal((await stored()).total, total)
  }
  await walkTo('meadow')
  await panel('trail')
  assert.match(await page.locator('#sheet').innerText(), /20 more tasks/)
  await cmd('close')
  await earnThrough(25)
  await walkTo('meadow')
  await page.locator('[data-place=pip]:visible').waitFor()
  await capture('06-meadow')
  await tap('[data-place=pip]')
  await panel('meadow')
  await capture('07-pip')
  await cmd('step:meet')
  await walkTo('greenhouse')
  await cmd('step:mend')
  await walkTo('windmill')
  await panel('meadow')
  assert.match(await page.locator('#sheet').innerText(), /25 \/ 28 tasks/)
  assert.equal(await page.locator('[data-do="step:mill"]').count(), 0)
  await cmd('close')
  await earnThrough(28)
  await hud('interact')
  await cmd('step:mill')
  const milled = await stored()
  assert.equal(milled.meadow, 3)
  await page.reload()
  await ready()
  assert.deepEqual(await stored(), milled)
  await earnThrough(31)
  await walkTo('meadow')
  await page.locator('[data-place=pond]:visible').waitFor()
  await hud('map')
  await capture('08-trail-map')
  await tap('[data-go=pond]')
  await cmd('step:fill')
  await walkTo('patch')
  await cmd('step:water')
  await earnThrough(35)
  await page.keyboard.press('e')
  await cmd('step:pick')
  await page.getByRole('button', { name: /^Unripe strawberry/ }).first().tap()
  assert.match(await page.locator('.basket').innerText(), /Still growing/)
  await capture('09-harvest')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /^Ripe strawberry/ }).first().tap()
  assert.equal((await stored()).meadow, 6)
  await hud('map')
  await cmd('guide')
  await cmd('step:bake')
  await panel('batch')
  await capture('10-paw-buns')
  await cmd('wear:berry')
  const restored = await stored()
  assert.equal(restored.wearing, 'berry')
  assert.equal(restored.meadow, 7)
  assert.equal(await page.locator('#hud [data-act=wallet] span').innerText(), '31')
  await page.reload()
  await ready()
  assert.deepEqual(await stored(), restored)
  await walkTo('picnic')
  await cmd('recipe:0')
  await cmd('recipe:1')
  await cmd('recipe:2')
  assert.equal(await page.locator('#sheet h2').textContent(), 'Meadow milk')
  await tap('#sheet .close')
  await walkTo('meadow')
  await page.locator('canvas[aria-label^="Strawberry Meadow"]').waitFor()
  await capture('11-restored')
  await page.keyboard.press('Escape')
  await page.locator('canvas[aria-label^="Inn grounds"]').waitFor()
  await page.close()

  current = desktop
  await desktop.context().setOffline(true)
  assert.ok((await desktop.goto(url)).fromServiceWorker())
  const profile = desktop.getByRole('button', { name: /Innkeeper profile/ })
  await profile.waitFor()
  assert.equal(await desktop.locator('#sheet').isVisible(), false)
  assert.equal(await desktop.locator('.quest-copy strong').textContent(), 'Water the plants')
  await profile.click()
  assert.match(await desktop.locator('#sheet .profile').innerText(), /^0 tasks completed\s+0 acorns to spend/)
  await desktop.getByRole('button', { name: /Sound · Off/ }).click()
  await desktop.reload()
  await profile.click()
  await desktop.getByRole('button', { name: /Sound · On/ }).waitFor()
  await capture('12-desktop-profile')
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(errors)
  await capture('failure').catch(console.error)
  throw error
} finally {
  if (server.listening) {
    server.close()
    server.closeAllConnections()
  }
  try {
    for (const { context, name } of contexts) {
      await context.tracing.stop({ path: resolve(output, name + '.zip') })
    }
  } finally {
    await browser.close()
  }
}
writeFileSync(resolve(output, 'passed.json'), JSON.stringify({
  chromium: browser.version(),
  errors,
}, null, 2))
console.log('Offline play, 35 tasks, Fable, bakery, Strawberry Meadow, outfits and local autosave passed.')
