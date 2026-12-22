import index from '../index.html'
import { gameAssets } from './assets.mjs'

const assets = gameAssets(path => path)
const routes = { '/': index }
for (const path of [...Object.values(assets), 'assets/fonts/nunito-game.woff2', 'assets/fonts/fraunces.woff2']) {
  routes['/' + path] = () => new Response(Bun.file(new URL('../' + path, import.meta.url)))
}

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 3000,
  development: { hmr: true },
  routes,
})
console.log('The Little Acorn Inn', server.url.href)
