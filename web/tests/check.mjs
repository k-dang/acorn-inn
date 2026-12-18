// Test service worker installation on a disposable loopback origin, then
// shut down that origin before the player opens a single quest.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const bundle = new URL('../../dist/Acorn-Inn-Web/', import.meta.url)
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
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const url = 'http://127.0.0.1:' + server.address().port + '/game/'
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const page = await ctx.newPage(),
    errors = []
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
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
  await hud('finish')
  await tap('#hud nav [data-act=quests]')
  for (const title of ['Read <a> & "relax"', 'Tea', 'Make the bed', 'Call a friend']) {
    await page.locator('input[name=task]').fill(title)
    await tap('#sheet [type=submit]')
  }
  await tap('#sheet .close')
  assert.equal(await page.locator('.quest-copy strong').textContent(), 'Read <a> & "relax"')
  for (let i = 2; i <= 5; i++) {
    await page.waitForTimeout(590)
    await hud('finish')
    assert.equal((await stored()).total, i)
  }
  await hud('map')
  await tap('[data-go=bakery]')
  await tap('[data-place=souvenir]')
  await panel('room')
  await cmd('look:bakery')
  await cmd('wear:bakery')
  assert.equal((await stored()).wearing, 'bakery')
  await hud('map')
  await tap('[data-go=inn]')
  await tap('[data-place=desk]')
  await panel('inn')
  await cmd('stay')
  await cmd('lamp:rose')
  await cmd('cocoa')
  await cmd('book:0')
  await cmd('book:1')
  await cmd('book:2')
  await page.getByRole('button', { name: 'The end' }).tap()
  assert.match(await page.locator('#hud [data-act=rooms]').textContent(), /attic/)
  await hud('back')
  await tap('[data-place=stairs]')
  await panel('rooms')
  await cmd('visit:bakery')
  assert.match(await page.locator('#hud [data-act=rooms]').textContent(), /Bakery/)
  await hud('back')
  await hud('back')
  await page.locator('.interior-nav').waitFor({ state: 'hidden' })
  await page.reload()
  await ready()
  const state = await stored()
  assert.equal(state.total, 5)
  assert.equal(state.lamp, 'rose')
  assert.equal(state.cocoa, true)
  assert.equal(state.wearing, 'bakery')
  await hud('mail')
  await cmd('post')
  await page.fill('[name=request]', 'Bring a book')
  const note = 'Meet me by the <river> & bring tea. ' + '🌸'.repeat(90)
  await page.fill('[name=note]', note)
  await tap('#sheet form button')
  const link = await page.inputValue('#sheet textarea')
  assert.ok(link.startsWith(url + '#quest='))
  await cmd('mail')
  await cmd('receive')
  await page.fill('[name=post]', link)
  await tap('#sheet form button')
  assert.equal(await page.locator('#sheet .post p').textContent(), note)
  await tap('#sheet .close')
  const invite = await ctx.newPage()
  await invite.goto(link)
  await invite.locator('#sheet[data-panel=receive]').waitFor()
  assert.equal((await stored()).tasks.length, 0)
  await invite.locator('[data-do=accept]').tap()
  await page.waitForFunction(
    () => document.querySelector('.quest-copy strong')?.textContent === 'Bring a book',
  )
  assert.equal((await stored()).tasks[0].note, note)
  assert.equal(new URL(invite.url()).hash, '')
  await invite.close()
  assert.deepEqual(errors, [])
  console.log(
    'Offline restore, touch navigation, five tasks, bakery, hat, Pip’s stay, reload and postcard passed.',
  )
} finally {
  if (server.listening) server.close()
  await browser.close()
}
