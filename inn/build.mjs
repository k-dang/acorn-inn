// The board's Play buttons open the current game alongside it.
import '../meadow/build.mjs';
import { gifts } from '../meadow/gifts.ts';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const inn = import.meta.dir;
const read = file => readFileSync(resolve(inn, file), 'utf8');
const uri = (name, type, folder = 'art') =>
  'data:' + type + ';base64,' + readFileSync(resolve(inn, folder, name)).toString('base64');
const capture = id => uri(id + '.jpg', 'image/jpeg', 'captures');

const fonts = [['Fraunces', '100 900'], ['Nunito', '200 1000']].map(([family, weight]) => {
  const url = uri(family.toLowerCase() + '.woff2', 'font/woff2');
  return `@font-face{font-family:"${family}";src:url(${url}) format("woff2");font-weight:${weight};font-display:swap}`;
}).join('\n');

const result = await Bun.build({
  entrypoints: [resolve(inn, 'src/engine.js')],
  target: 'browser',
  format: 'iife',
  minify: true
});
if (!result.success || result.outputs.length !== 1) throw new AggregateError(result.logs, 'Unable to bundle the inn');
const engine = (await result.outputs[0].text()).replace(/<\/script/gi, '<\\/script');
const glb = uri('keeper.glb', 'model/gltf-binary');
const wings = JSON.parse(read('wings.json'));
const licenses = ['art/fraunces-LICENSE.txt', 'art/nunito-LICENSE.txt'];
function page(template, filename) {
  const includes = template === 'play' ? [...licenses, '../node_modules/three/LICENSE'] : licenses;
  const legal = includes.map(read).join('\n\n').replaceAll('-->', '—>');
  const html = read('src/' + template + '.html')
    .replace('@@engine@@', () => engine)
    .replace('@@pan@@', () => read('src/pan.js'))
    .replace('@@wings@@', () => JSON.stringify(wings.map(wing => template === 'vision' ? {
      ...wing, image: capture(wing.id),
      gift: gifts.find(g => g.id === wing.id)?.note ?? 'Maple opens a bakery across the bridge.'
    } : { ...wing, image: uri(wing.id + '.webp', 'image/webp') })))
    .replace(/@@shot:([a-z]+)@@/g, (_, key) => capture(key))
    .replace('@@hotel@@', () => read('src/hotel.js'))
    .replace(/@@([a-z]+)@@/g, (_, key) =>
      ({ fonts, glb })[key] ?? uri(key + '.webp', 'image/webp'))
    .replace('</html>', () => '<!--\n' + legal + '\n-->\n</html>');
  if (/@@[a-z]+@@/i.test(html)) throw new Error('Unfilled slot in ' + filename);
  writeFileSync(resolve(inn, '..', filename), html);
  console.log(filename, (Buffer.byteLength(html)/1048576).toFixed(2) + ' MiB');
}
page('vision', 'Acorn-Inn.html');
page('play', 'First-Stay.html');

