// Run with `bun inn/build.mjs`. Each page carries its own runtime, type and artwork.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const inn = import.meta.dir;
const read = file => readFileSync(resolve(inn, file), 'utf8');
const uri = (name, type) =>
  'data:' + type + ';base64,' + readFileSync(resolve(inn, 'art', name)).toString('base64');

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
const wings = JSON.parse(read('wings.json')).map(wing => ({
  ...wing, image: uri(wing.id + '.webp', 'image/webp')
}));
const licenses = ['art/fraunces-LICENSE.txt', 'art/nunito-LICENSE.txt'];
function page(template, filename) {
  const includes = template === 'play' ? [...licenses, '../node_modules/three/LICENSE'] : licenses;
  const legal = includes.map(read).join('\n\n').replaceAll('-->', '—>');
  const html = read('src/' + template + '.html')
    .replace('@@engine@@', () => engine)
    .replace('@@pan@@', () => read('src/pan.js'))
    .replace('@@wings@@', () => JSON.stringify(wings))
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

