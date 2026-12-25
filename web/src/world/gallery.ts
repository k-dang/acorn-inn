import * as T from 'three'
import { findIds, habitatSize, strandLimit, type Album, type Find } from '../game/album'
import { flower } from './garden'
import { Shapes } from './shapes'
import { shell, treasure } from './treasures'

const oak = '#9a502d', maple = '#e49649', gold = '#ffca50', cream = '#ffeac0'
const { sin, cos, PI } = Math

export function makeGallery() {
  const root = new T.Group()
  const s = new Shapes()
  for (const x of [-3.1, 0, 3.1]) {
    s.add('timber', oak, x, 0.48, -1.52, 2.69, 0.93, 1.68)
    s.add('timber', maple, x, 0.95, -1.52, 2.87, 0.17, 1.84)
    for (const d of [-1, 1]) {
      s.add('timber', x ? '#338577' : '#c65539', x + d * 0.63, 0.49, -0.67, 1.18, 0.65, 0.08)
      s.add('fruit', gold, x + d * 0.19, 0.52, -0.59, 0.07, 0.07, 0.07)
    }
  }
  // A planted conservatory and a brass-framed tide tank.
  s.add('leaf', '#79af47', -3.1, 1.05, -1.49, 1.36, 0.27, 0.86)
  s.add('timber', '#218fa4', 3.1, 1.79, -2.24, 2.68, 1.63, 0.12)
  s.add('timber', '#ffd58a', 3.1, 1.07, -1.5, 2.62, 0.12, 1.48)
  for (const d of [-1, 1]) {
    for (const z of [-2.23, -0.77]) s.add('post', oak, 3.1 + 1.29 * d, 1.82, z, 0.052, 1.6, 0.052)
    s.add('timber', gold, 3.1, 2.6, -1.5 + 0.73 * d, 2.76, 0.09, 0.12)
    s.add('timber', gold, 3.1 + d * 1.31, 2.6, -1.5, 0.1, 0.09, 1.52)
    s.add('post', cream, d * 0.91, 1.06, -1.34, 0.41, 0.07, 0.41)
  }
  const water = new T.Mesh(new T.BoxGeometry(2.58, 1.37, 1.44),
    new T.MeshPhongMaterial({ color: '#51e6ec', transparent: true, opacity: 0.22, depthWrite: false }))
  water.position.set(3.1, 1.81, -1.5)
  root.add(water)
  for (let i = 0; i < 18; i++) {
    const x = 1.12 * sin(i * 2.4), z = -1.54 + 0.54 * cos(i * 3.8)
    const h = 1.44 + 0.21 * sin(i * 1.6) + (z < -1.6 ? 0.32 : 0)
    s.beam('#45803d', x - 3.1, 1.1, z, x - 3.1, h, z, 0.024)
    flower(s, x - 3.1, h, z, 0.18, ['#fff7de', '#ff7858', '#ed9dde'][i % 3], gold, 0.9)
    s.add('leaf', '#6fbb48', x - 3, h - 0.17, z, 0.21, 0.065, 0.1, 0, i, 0.5)
    s.add('stone', i % 2 ? cream : '#ec956c', 3.1 + x, 1.14, z, 0.12, 0.09, 0.1)
    if (i % 2) s.add('leaf', '#69c97b', 3.1 + x, 1.32, -2.07, 0.09, 0.4, 0.09, 0, 0, sin(i) * 0.4)
  }
  // The stove sits between the two specimen plates.
  s.add('post', '#403248', 0, 1.09, -1.49, 0.46, 0.12, 0.46)
  s.add('fruit', '#338687', 0, 1.31, -1.49, 0.42, 0.28, 0.42)
  s.add('post', cream, 0, 1.51, -1.49, 0.39, 0.07, 0.39)
  s.add('fruit', gold, 0, 1.58, -1.49, 0.09, 0.08, 0.09)
  root.add(s.build())
  function display(id: Find, x: number, y: number, z: number, size: number) {
    const obj = treasure(id)
    obj.position.set(x, y, z)
    obj.scale.setScalar(size)
    root.add(obj)
    return obj
  }
  const specimens = {
    apple: display('apple', -0.91, 1.38, -1.34, 0.85),
    mushroom: display('mushroom', 0.91, 1.4, -1.34, 0.88),
    shell: display('shell', 2.28, 1.32, -1.1, 0.8),
    bottle: display('bottle', 3.99, 1.39, -1.32, 0.8),
  }
  const animals = Array.from({ length: habitatSize }, () => ({
    fish: display('fish', 0, 0, 0, 0.51), butterfly: display('butterfly', 0, 0, 0, 0.52),
  }))
  const ornaments = Array.from({ length: strandLimit }, (_, i) => {
    const b = new Shapes()
    const x = 2.28 + i * 0.82
    b.beam(gold, x, 0.92, -0.51, x, 0.35, -0.51, 0.022)
    for (const y of [0.75, 0.57]) b.add('stone', '#66efe4', x, y, -0.51, 0.09, 0.1, 0.08)
    shell(b, x, 0.27, -0.5, 0.42)
    const obj = b.build()
    root.add(obj)
    return obj
  })
  const prize = new Shapes()
  prize.add('fruit', gold, 0, 0, 0, 0.37, 0.49, 0.37)
  prize.add('fruit', '#b76724', 0, 0.26, 0, 0.46, 0.24, 0.46)
  prize.beam(oak, 0, 0.39, 0, 0.11, 0.68, 0, 0.06)
  prize.add('leaf', '#92d43e', -0.16, 0.61, 0, 0.25, 0.1, 0.12, 0, 0, -0.37)
  prize.add('ring', gold, 0, 0.04, -0.16, 0.97, 0.97, 0.43)
  const acorn = prize.build()
  root.add(acorn)
  function refresh(a: Album) {
    for (const [id, obj] of Object.entries(specimens)) obj.visible = a.found.includes(id as Find)
    animals.forEach(({ fish, butterfly }, i) => {
      fish.visible = i < a.collection.fish
      butterfly.visible = i < a.collection.butterfly
    })
    ornaments.forEach((obj, i) => obj.visible = i < a.collection.strands)
    acorn.visible = a.found.length === findIds.length
    return true
  }
  function update(t: number) {
    acorn.position.set(0, 3.12 + 0.08 * sin(t * 2), -2.1)
    acorn.rotation.y = 0.32 * sin(t)
    animals.forEach(({ fish, butterfly }, i) => {
      const a = t * 0.86 + i * 2 * PI / habitatSize
      fish.position.set(3.1 + 0.83 * sin(a), 1.86 + 0.24 * sin(2 * a + i), -1.57 + 0.29 * cos(a))
      fish.rotation.y = Math.atan2(sin(a) * 0.35, cos(a))
      butterfly.position.set(-3.1 + sin(a), 2.22 + 0.25 * cos(3 * a), -1.46 + 0.53 * cos(a))
      butterfly.rotation.z = 0.43 * cos(a)
      butterfly.scale.x = 0.36 + 0.16 * sin(12 * t + i)
    })
  }
  return { root, refresh, update }
}
