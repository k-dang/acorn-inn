import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs'
import { resolve, parse } from 'node:path'
import { createHash } from 'node:crypto'
import { gameAssets } from './assets.mjs'

const dir = resolve(import.meta.dir, '..')
const dist = resolve(dir, '../dist')
const site = resolve(dist, 'Acorn-Inn-Web')
const read = (file) => readFileSync(resolve(dir, file), 'utf8')
const digest = data => createHash('sha256').update(data).digest('hex').slice(0, 16)
const files = new Map()
function asset(path, body) {
  const { name, ext } = parse(path)
  const url = 'assets/' + name + '.' + digest(body) + ext
  files.set(url, body)
  return url
}
const resource = path => asset(path, readFileSync(resolve(dir, path)))

const build = await Bun.build({
  entrypoints: [resolve(dir, 'src/main.ts')],
  format: 'iife',
  target: 'browser',
  minify: true,
})
if (!build.success) throw new AggregateError(build.logs, 'Could not build the game')
const art = gameAssets(resource)
const script = await build.outputs[0].text()
const licenses = ['../node_modules/three/LICENSE', 'assets/fonts/nunito-LICENSE.txt', 'assets/fonts/fraunces-LICENSE.txt'].map(read).join('\n')
const game =
  read('index.html')
    .replace(/assets\/fonts\/[\w-]+\.woff2/g, path => resource(path))
    .replace('assets/portraits/keeper.webp', () => art['hat-keeper'])
    .replace(/<link rel="stylesheet" href="(.+?)">/g, (_, path) => {
      return '<link rel="stylesheet" href="' + resource(path) + '">'
    })
    .replace('<script type="application/json" id="resources">', tag => tag + JSON.stringify(art))
    .replace(/<script type="module" src="[^"]+"><\/script>/, () => '<script defer src="' + asset('game.js', script) + '"></script>') +
  '\n<!--\n' + licenses.replaceAll('-->', '\u2014>') + '\n-->'

const html = game.replace('</head>', `<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" href="./keeper-192.png">
<link rel="icon" href="./keeper-192.png">
<script>
if ('serviceWorker' in navigator && isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline installation unavailable', error))
  })
}
</script>
</head>`)
files.set('index.html', html)
files.set('manifest.webmanifest', read('manifest.webmanifest'))
for (const size of [192, 512]) {
  const icon = 'keeper-' + size + '.png'
  files.set(icon, readFileSync(resolve(dir, 'assets/portraits', icon)))
}
const version = digest(JSON.stringify(Array.from(files, ([name, body]) => [name, digest(body)])))
const worker = read('sw.js').replace('@@version@@', version)
  .replace("'@@files@@'", JSON.stringify([...files.keys()]))
const assets = resolve(site, 'assets')
mkdirSync(assets, { recursive: true })
for (const [name, body] of files) writeFileSync(resolve(site, name), body)
writeFileSync(resolve(site, 'sw.js'), worker)
writeFileSync(resolve(site, '_headers'), '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n')
for (const name of readdirSync(assets)) {
  if (/\.[a-f0-9]{16}\.\w+$/.test(name) && !files.has('assets/' + name)) unlinkSync(resolve(assets, name))
}
console.log('Acorn-Inn-Web', files.size, 'offline files')
