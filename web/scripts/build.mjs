// Run with Bun. The portable game and the installable site share one self-contained page.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { gameAssets } from './assets.mjs'

const dir = resolve(import.meta.dir, '..')
const dist = resolve(dir, '../dist')
const read = (file) => readFileSync(resolve(dir, file), 'utf8')
const write = (file, data) => writeFileSync(resolve(dist, file), data)
const uri = (path, mime = 'image/webp') =>
  'data:' + mime + ';base64,' + readFileSync(resolve(dir, path)).toString('base64')

const build = await Bun.build({
  entrypoints: [resolve(dir, 'src/main.ts')],
  format: 'iife',
  target: 'browser',
  minify: true,
})
if (!build.success) throw new AggregateError(build.logs, 'Could not build the game')
const art = gameAssets(uri)
const script = (await build.outputs[0].text()).replace(/<\/script/gi, '<\\/script')
const licenses = ['../node_modules/three/LICENSE', 'assets/fonts/nunito-LICENSE.txt'].map(read).join('\n')
const game =
  read('index.html')
    .replace('assets/fonts/nunito-game.woff2', () => uri('assets/fonts/nunito-game.woff2', 'font/woff2'))
    .replace('assets/portraits/keeper.webp', () => art['hat-keeper'])
    .replace(/<link rel="stylesheet" href="(.+?)">/g, (_, path) => '<style>' + read(path) + '\n</style>')
    .replaceAll('</style>\n<style>', '')
    .replace('<script type="application/json" id="resources">', tag => tag + JSON.stringify(art))
    .replace(/<script type="module" src="[^"]+"><\/script>/, () => '<script>' + script + '</script>') +
  '\n<!--\n' +
  licenses.replaceAll('-->', '\u2014>') +
  '\n-->'

mkdirSync(dist, { recursive: true })
write('Little-Acorn-Inn.html', game)
console.log('Little-Acorn-Inn.html', (Buffer.byteLength(game) / 1048576).toFixed(2) + ' MiB')

const site = game.replace(
  '</head>',
  `<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" href="./keeper-192.png">
<link rel="icon" href="./keeper-192.png">
<script>
if ('serviceWorker' in navigator && isSecureContext && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline installation unavailable', error))
}
</script>
</head>`,
)
mkdirSync(resolve(dist, 'Acorn-Inn-Web'), { recursive: true })
const hash = createHash('sha256')
for (const [name, body] of Object.entries({
  'index.html': site,
  'manifest.webmanifest': read('manifest.webmanifest'),
  'keeper-192.png': readFileSync(resolve(dir, 'assets/portraits/keeper-192.png')),
  'keeper-512.png': readFileSync(resolve(dir, 'assets/portraits/keeper-512.png')),
})) {
  write('Acorn-Inn-Web/' + name, body)
  hash.update(body)
}
write('Acorn-Inn-Web/sw.js', read('sw.js').replace('@@version@@', hash.digest('hex').slice(0, 16)))
