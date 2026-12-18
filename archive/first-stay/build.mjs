import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const inn = import.meta.dir;
const read = file => readFileSync(resolve(inn, file), 'utf8');
const uri = (name, type, folder = '../../web/assets/artwork') =>
  'data:' + type + ';base64,' + readFileSync(resolve(inn, folder, name)).toString('base64');

const fonts = [['Fraunces', '100 900'], ['Nunito', '200 1000']].map(([family, weight]) => {
  const url = uri(family.toLowerCase() + '.woff2', 'font/woff2', '../../web/assets/fonts');
  return `@font-face{font-family:"${family}";src:url(${url}) format("woff2");font-weight:${weight};font-display:swap}`;
}).join('\n');

const result = await Bun.build({
  entrypoints: [resolve(inn, 'engine.js')],
  target: 'browser',
  format: 'iife',
  minify: true
});
if (!result.success || result.outputs.length !== 1) throw new AggregateError(result.logs, 'Unable to bundle the inn');
const engine = (await result.outputs[0].text()).replace(/<\/script/gi, '<\\/script');
const glb = uri('keeper.glb', 'model/gltf-binary', '../../web/assets/models');
const wings = JSON.parse(read('../../web/data/wings.json'));
const licenses = ['../../web/assets/fonts/fraunces-LICENSE.txt', '../../web/assets/fonts/nunito-LICENSE.txt'];
const legal = [...licenses, '../../node_modules/three/LICENSE'].map(read).join('\n\n').replaceAll('-->', '—>');
const html = read('play.html')
  .replace('@@engine@@', () => engine)
  .replace('@@wings@@', () => JSON.stringify(wings.map(wing => ({
    ...wing, image: uri(wing.id + '.webp', 'image/webp')
  }))))
  .replace('@@hotel@@', () => read('hotel.js'))
  .replace(/@@([a-z]+)@@/g, (_, key) => ({ fonts, glb })[key] ?? uri(key + '.webp', 'image/webp'))
  .replace('</html>', () => '<!--\n' + legal + '\n-->\n</html>');
const dist = resolve(inn, '../../dist');
mkdirSync(dist, { recursive: true });
writeFileSync(resolve(dist, 'First-Stay.html'), html);
