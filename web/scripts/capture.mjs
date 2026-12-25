// Capture the web release after bun run build.
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const output = new URL('../../dist/captures/', import.meta.url)
mkdirSync(output, { recursive: true })
const wings = JSON.parse(readFileSync(new URL('../data/wings.json', import.meta.url), 'utf8'))
const browser = await chromium.launch({
  args: process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu'] : ['--enable-unsafe-swiftshader'],
})
try {
  // A disposable profile isolates the example quests from players' saves.
  const page = await browser.newPage({
    viewport: { width: 390, height: 730 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const ready = () => page.locator('#splash').waitFor({ state: 'detached' })
  const act = (id) => page.locator('#hud [data-act="' + id + '"]:visible').first().tap()
  const choose = (id) => page.locator('#sheet [data-do="' + id + '"]').first().tap()
  async function capture(id) {
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())))
    await page.screenshot({
      path: fileURLToPath(new URL(id + '.jpg', output)),
      quality: 88,
      scale: page.viewportSize().width === 390 ? 'device' : 'css',
      animations: 'disabled',
    })
    console.log(id)
  }
  async function load(total, wearing, lamp) {
    const save = {
      tasks: [
        { title: 'Water the plants', daily: true },
        { title: 'Pick up library books', daily: false },
      ],
      total,
      wearing,
      lamp,
      owned: wings.filter((wing) => wing.at <= total).map((wing) => wing.id),
      sound: false,
    }
    await page.evaluate((s) => localStorage.setItem('acorn-inn/grounds-v1', JSON.stringify(s)), save)
    await page.reload()
    await ready()
    await page.locator('#hud [data-act="profile"]').getByText('Lv. ' + (save.owned.length + 2)).waitFor()
  }
  async function room(id, name = id) {
    await act('map')
    if (id === 'bakery') {
      await page.locator('[data-go=bakery]').tap()
      await page.locator('.indoor[data-place=resident]').waitFor()
    } else {
      await page.locator('[data-go=inn]').tap()
      const stairs = page.locator('[data-place=stairs]')
      await stairs.waitFor()
      if (id !== 'lobby') {
        await stairs.tap()
        await choose('enter:' + id)
      }
    }
    await act('labels')
    await page.locator('#markers .indoor:visible').first().waitFor({ state: 'hidden' })
    await capture(name)
  }

  const root = new URL('../../dist/Acorn-Inn-Web/', import.meta.url)
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      const path = new URL(request.url).pathname.slice(1) || 'index.html'
      if (!/^(assets\/)?[\w-]+(?:\.[\w-]+)*$/.test(path)) return new Response(null, { status: 404 })
      return new Response(Bun.file(new URL(path, root)))
    },
  })
  try {
    await page.goto(server.url.href)
    await page.waitForFunction(() => navigator.serviceWorker.controller)
  } finally {
    await server.stop(true)
  }
  await ready()
  await choose('skip')
  await capture('phone')
  await load(5, 'bakery', 'rose')
  await capture('grounds')
  for (const panel of ['quests', 'map']) {
    await act(panel)
    await capture(panel)
    await choose('close')
  }

  await page.setViewportSize({ width: 900, height: 630 })
  await load(2, '', 'gold')
  await room('lobby')
  for (const lamp of ['gold', 'rose']) {
    await load(2, '', lamp)
    await room('attic', lamp === 'rose' ? 'berry' : 'gold')
  }
  await load(2, '', 'rose')
  await room('attic')
  for (const { id } of wings) {
    await load(20, id, 'rose')
    await room(id)
  }
  await page.reload()
  await ready()
  await capture('restored')
  await page.setViewportSize({ width: 390, height: 730 })
  await act('outfits')
  await capture('outfits')
  await choose('close')
  await act('profile')
  await capture('save')
} finally {
  await browser.close()
}
