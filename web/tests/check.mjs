// Test service worker installation on a disposable loopback origin, then
// shut down that origin before the player opens a single quest.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const bundle = new URL('../../dist/Acorn-Inn-Web/', import.meta.url)
const portable = new URL('../Little-Acorn-Inn.html', bundle)
const output = resolve(import.meta.dir, '../../dist/verification', new Date().toISOString().replaceAll(':', '-'))
mkdirSync(output, { recursive: true })
console.log('Evidence', output)
const types = {
  html: 'text/html; charset=utf-8',
  js: 'application/javascript',
  png: 'image/png',
  webmanifest: 'application/manifest+json',
}
const files = ['index.html', 'manifest.webmanifest', 'keeper-192.png', 'keeper-512.png', 'sw.js']
const server = createServer((req, res) => {
  const name = req.url?.startsWith('/game/') ? req.url.slice(6) || 'index.html' : ''
  if (!files.includes(name)) {
    res.writeHead(404).end()
    return
  }
  res
    .writeHead(200, { 'Content-Type': types[name.split('.').pop()] })
    .end(readFileSync(new URL(name, bundle)))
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
  await current.screenshot({ path: resolve(output, name + '.png'), timeout: 10000 })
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
  const cached = await page.evaluate(async () =>
    Promise.all(
      ['index.html', 'manifest.webmanifest', 'keeper-192.png', 'keeper-512.png'].map(async (name) =>
        Boolean(await caches.match('./' + name)),
      ),
    ),
  )
  assert.ok(cached.every(Boolean))
  await new Promise((resolve) => {
    server.close(resolve)
    // Chromium can preconnect without sending a request on the spare socket.
    server.closeAllConnections()
  })
  await ctx.setOffline(true)
  const response = await page.reload()
  assert.ok(response.fromServiceWorker())
  await ready()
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
  await page.locator('[data-place=fable]').waitFor()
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
  await hud('profile')
  await capture('05-export')
  const [download] = await Promise.all([page.waitForEvent('download'), cmd('export')])
  assert.equal(download.suggestedFilename(), 'Acorn-Inn-save.json')
  const save = resolve(output, download.suggestedFilename())
  await download.saveAs(save)
  const exported = JSON.parse(readFileSync(save, 'utf8'))
  assert.deepEqual(exported, await stored())
  await page.close()

  const desktop = await openGame('desktop', { offline: true })
  await desktop.goto(portable.href)
  const profile = desktop.getByRole('button', { name: /Innkeeper profile/ })
  await profile.click()
  const summary = desktop.locator('#sheet .profile')
  assert.match(await summary.innerText(), /^0 tasks completed/)
  const [chooser] = await Promise.all([
    desktop.waitForEvent('filechooser'),
    desktop.getByRole('button', { name: 'Import save' }).click(),
  ])
  await chooser.setFiles(save)
  const confirm = desktop.getByRole('button', { name: 'Import', exact: true })
  await confirm.waitFor()
  await capture('06-confirm')
  await Promise.all([desktop.waitForEvent('load'), confirm.click()])
  assert.equal(await desktop.locator('.quest-copy strong').innerText(), 'Pack the picnic')
  await profile.click()
  assert.match(await summary.innerText(), /^5 tasks completed\s+1 acorns? to spend\s+2 looks collected/)
  assert.deepEqual(await desktop.evaluate(() => JSON.parse(localStorage.getItem('acorn-inn/grounds-v1'))), exported)
  await capture('07-restored')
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
console.log('Offline play, five tasks, bakery, outfits, Fable and desktop save transfer passed.')
