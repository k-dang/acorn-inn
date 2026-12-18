// Run after bun run build, before bundling the design canvas.
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const output = new URL('captures/', import.meta.url)
mkdirSync(output, { recursive: true })
const wings = JSON.parse(readFileSync(new URL('../../web/data/wings.json', import.meta.url), 'utf8'))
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
    offline: true,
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
  async function load(total, wearing, lamp, cocoa) {
    const save = {
      tasks: [
        { title: 'Water the plants', daily: true },
        { title: 'Pick up library books', daily: false },
      ],
      total,
      wearing,
      lamp,
      cocoa,
      owned: wings.filter((wing) => wing.at <= total).map((wing) => wing.id),
      sound: false,
      collected: ['flower', 'mushroom', 'shell', 'berry'],
      mailRead: 0,
    }
    await page.evaluate((s) => localStorage.setItem('acorn-inn/grounds-v1', JSON.stringify(s)), save)
    await page.reload()
    await ready()
    await page.locator('#hud [data-act="profile"]').getByText('Lv. ' + (save.owned.length + 2)).waitFor()
  }
  async function room(id, name = id) {
    await act('map')
    await choose('rooms')
    await choose('visit:' + id)
    await act('explore')
    await page.locator('#markers .indoor:visible').first().waitFor({ state: 'hidden' })
    await capture(name)
  }

  await page.goto(new URL('../../dist/Little-Acorn-Inn.html', import.meta.url).href)
  await ready()
  await capture('phone')
  await load(5, 'bakery', 'rose', true)
  await capture('grounds')
  for (const panel of ['quests', 'map']) {
    await act(panel)
    await capture(panel)
    await choose('close')
  }
  await act('mail')
  await choose('post')
  await page.fill('[name=request]', 'Take a tea break')
  await page.fill('[name=note]', 'Meet me on the porch. I saved you the last strawberry bun.')
  await page.locator('[name=note]').blur()
  await capture('post')

  await page.setViewportSize({ width: 900, height: 630 })
  await load(2, '', '', false)
  await room('lobby')
  await room('attic', 'off')
  for (const lamp of ['gold', 'rose']) {
    await load(2, '', lamp, false)
    await room('attic', lamp === 'rose' ? 'berry' : 'gold')
  }
  await load(2, '', 'rose', true)
  await room('attic')
  for (const { id } of wings) {
    await load(20, id, 'rose', true)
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
