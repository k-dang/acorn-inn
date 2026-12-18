// Rebuild the wardrobe thumbnails from the live character with bun web/scripts/portraits.mjs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import sets from '../data/outfits.json'

const here = import.meta.dir
const output = resolve(here, '../assets/portraits')
const keeper = readFileSync(resolve(here, '../assets/models/keeper.glb')).toString('base64')
const hats = JSON.parse(readFileSync(resolve(here, '../data/wings.json'), 'utf8')).map((w) => w.id)
const bundle = await Bun.build({
  entrypoints: [import.meta.path],
  target: 'browser',
  format: 'iife',
  minify: true,
  plugins: [
    {
      name: 'portrait',
      setup(build) {
        build.onLoad({ filter: /portraits\.mjs$/ }, () => ({
          loader: 'js',
          contents:
            "import * as T from 'three'; import { makeKeeper } from '../src/characters/keeper'; window.kit = { T, makeKeeper };",
        }))
      },
    },
  ],
})
if (!bundle.success) throw new AggregateError(bundle.logs)
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
try {
  const page = await browser.newPage({ offline: true })
  await page.addScriptTag({ content: await bundle.outputs[0].text() })
  const portraits = await page.evaluate(
    async ({ keeper, hats, sets }) => {
      const { T, makeKeeper } = window.kit
      const actor = await makeKeeper('data:model/gltf-binary;base64,' + keeper)
      actor.root.getObjectByName('Tail').visible = false
      const scene = new T.Scene()
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
      renderer.setSize(1536, 1536)
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFSoftShadowMap
      const camera = new T.OrthographicCamera(-0.715, 0.715, 0.715, -0.715, 0.1, 30)
      camera.position.set(0, 6, 9)
      camera.lookAt(0, 0, 0)
      // Spread a warm key over a disc to soften shadows under the brims.
      for (let i = 0; i < 7; i++) {
        const key = new T.DirectionalLight(0xfff0d5, 3.4 / 7)
        const a = i * 2.4,
          r = Math.sqrt(i) * 1.46
        key.position.set(-6 + r * Math.cos(a), 7 + r * Math.cos(a), 4 + r * Math.sin(a))
        key.castShadow = true
        key.shadow.mapSize.set(768, 768)
        key.shadow.normalBias = 0.006
        Object.assign(key.shadow.camera, { left: -2, right: 2, bottom: -2, top: 2, far: 18 })
        scene.add(key)
      }
      const rim = new T.DirectionalLight(0xffdfae, 3.52)
      rim.position.set(2, 2, -5)
      const fill = new T.DirectionalLight(0xdceaff, 0.48)
      fill.position.set(3, 1, 4)
      scene.add(actor.root, rim, fill, new T.HemisphereLight(0xe6f1ff, 0xffc69c, 0.98))
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 512
      const context = canvas.getContext('2d')
      context.imageSmoothingQuality = 'high'
      const results = {}
      const poses = {
        // Yaw, roll, camera height and happy expression.
        keeper: [0.225, -0.054, 1.014, false],
        bakery: [-0.235, 0.084, 1.16, true],
        baths: [0.16, -0.039, 1.093, false],
        hollow: [-0.205, 0.062, 1.125, false],
        tea: [0.235, -0.114, 0.996, true],
        snow: [-0.15, 0.045, 1.197, false],
        moon: [0.08, -0.03, 1.125, true],
      }
      for (const id of ['keeper', ...hats, ...sets.map((set) => set.id)]) {
        const [angle, roll, y, smile] = poses[id] ?? [-0.13, 0.048, 1.1, false]
        const radius = poses[id] ? 0.715 : 1.22
        if (!poses[id]) {
          camera.position.set(0, 2.8, 9)
          camera.lookAt(0, 0, 0)
        }
        actor.dress(id === 'keeper' ? '' : id)
        actor.update(0, 1, 0, angle)
        actor.update(0, 0, 0, angle)
        const head = actor.root.getObjectByName('Head')
        const eyes = actor.root.getObjectByName('Eyes')
        head.rotation.z = roll
        eyes.rotation.copy(head.rotation)
        eyes.morphTargetInfluences[0] = Number(smile)
        actor.root.getObjectByName('PawL').rotation.set(-1.28, 0, -0.32)
        actor.root.getObjectByName('PawR').rotation.set(-0.73, 0, 0.18)
        camera.left = -radius + 0.075 * angle
        camera.right = radius + 0.075 * angle
        camera.top = y + radius
        camera.bottom = y - radius
        camera.updateProjectionMatrix()
        renderer.render(scene, camera)
        context.clearRect(0, 0, 512, 512)
        context.drawImage(renderer.domElement, 0, 0, 512, 512)
        results[id] = canvas.toDataURL('image/webp', 0.965).split(',')[1]
      }
      return results
    },
    { keeper, hats, sets },
  )
  for (const [id, data] of Object.entries(portraits)) {
    writeFileSync(resolve(output, id + '.webp'), Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
}
const sprite = readFileSync(resolve(output, 'keeper.webp')).toString('base64')
const iconBrowser = await chromium.launch()
try {
  const page = await iconBrowser.newPage({ offline: true })
  const icons = await page.evaluate(async (data) => {
    const img = new Image()
    img.src = 'data:image/webp;base64,' + data
    await img.decode()
    return [192, 512].map((n) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = n
      const ctx = canvas.getContext('2d')
      ctx.scale(n / 512, n / 512)
      const background = ctx.createLinearGradient(0, 0, 0, 512)
      background.addColorStop(0, '#9dc994')
      background.addColorStop(1, '#31654a')
      ctx.fillStyle = background
      ctx.fillRect(0, 0, 512, 512)
      ctx.fillStyle = '#ffdf93'
      ctx.beginPath()
      ctx.arc(256, 256, 207, 0, Math.PI * 2)
      ctx.fill()
      ctx.clip()
      ctx.shadowColor = '#78492561'
      ctx.shadowBlur = n * 0.026
      ctx.shadowOffsetY = n * 0.018
      ctx.drawImage(img, 41, 63, 430, 430)
      return canvas.toDataURL('image/png').split(',')[1]
    })
  }, sprite)
  for (const [i, n] of [192, 512].entries())
    writeFileSync(resolve(output, 'keeper-' + n + '.png'), Buffer.from(icons[i], 'base64'))
} finally {
  await iconBrowser.close()
}
