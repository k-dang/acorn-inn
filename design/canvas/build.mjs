import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import rooms from './rooms.json'
import outfits from './outfits.json'

const read = file => readFileSync(resolve(import.meta.dir, file), 'utf8')
const uri = (file, type) =>
  'data:' + type + ';base64,' + readFileSync(resolve(import.meta.dir, file)).toString('base64')
const capture = id => uri('captures/' + id + '.jpg', 'image/jpeg')
const wardrobe = id => uri('wardrobe/' + id + '.webp', 'image/webp')
const fonts = [['Fraunces', '100 900'], ['Nunito', '200 1000']].map(([family, weight]) => {
  const url = uri('fonts/' + family.toLowerCase() + '.woff2', 'font/woff2')
  return `@font-face{font-family:"${family}";src:url(${url}) format("woff2");font-weight:${weight};font-display:swap}`
}).join('\n')
const licenses = ['fonts/fraunces-LICENSE.txt', 'fonts/nunito-LICENSE.txt'].map(read).join('\n\n')
const html = read('src/vision.html')
  .replace('@@fonts@@', () => fonts)
  .replace('@@pan@@', () => read('src/pan.js'))
  .replace('@@meadowStyles@@', () => read('src/meadow.css'))
  .replace('@@meadowPage@@', () => read('src/meadow.html'))
  .replace('@@playPage@@', () => read('src/gameplay.html'))
  .replace(/@@play:([a-z-]+)@@/g, (_, id) => uri('captures/play/' + id + '.webp', 'image/webp'))
  .replace('@@meadowScript@@', () => read('src/meadow.js'))
  .replace(/@@meadow:([a-z0-9-]+)@@/g, (_, id) => uri('captures/meadow/' + id + '.webp', 'image/webp'))
  .replace('@@wings@@', () => JSON.stringify(rooms.map(room => ({
    ...room, image: capture(room.id), portrait: uri('artwork/' + room.id + '.webp', 'image/webp'),
    souvenir: wardrobe(room.id),
  }))))
  .replace('@@sets@@', () => JSON.stringify(outfits.map(set => ({ ...set, image: wardrobe(set.id) }))))
  .replace(/@@shot:([a-z]+)@@/g, (_, id) => capture(id))
  .replace(/@@([a-z]+)@@/g, (_, id) => uri('artwork/' + id + '.webp', 'image/webp'))
  .replace('</html>', () => '<!--\n' + licenses.replaceAll('-->', '—>') + '\n-->\n</html>')

const dist = resolve(import.meta.dir, '../../dist')
mkdirSync(dist, { recursive: true })
writeFileSync(resolve(dist, 'Acorn-Inn.html'), html)
