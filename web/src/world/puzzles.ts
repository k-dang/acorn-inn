import * as T from 'three'
import { flower } from './garden'
import { lightFixtures } from './interior'
import { channels, dryGarden, stars, wateredGarden, waterThrough } from './island-layout'
import { Shapes } from './shapes'
import { shell } from './treasures'

const { PI, sin, cos } = Math
const gold = '#ffbf52', pearl = '#ffefcc', water = '#40e5ee', stone = '#b97b55'
export function star(b: Shapes, color: string, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 0.4
    const dx = r * 0.335 * sin(a), dy = r * 0.335 * cos(a)
    b.add('leaf', color, x + dx, y + dy, z, 0.293 * r, 0.67 * r, 0.222 * r, 0, 0, -a)
  }
}

function spring() {
  const b = new Shapes(), flowing = new Shapes()
  for (let i = -2; i <= 2; i++) {
    const h = 1.26 - 0.193 * Math.abs(i)
    b.add('stone', i % 2 ? '#d18762' : '#f6ac82', 0.635 * i, 0.44 * h, -0.64, 0.7, 0.82 * h, 0.83, 0.12, i)
  }
  shell(b, 0, 1.43, -0.53, 2.39)
  flowing.add('fruit', '#fffddb', 0, 1.71, -0.164, 0.38, 0.38, 0.38)
  flowing.add('timber', '#93faff', 0, 0.86, 0.14, 0.645, 1.43, 0.37, -0.34)
  b.add('post', stone, 0, 0.14, 0.52, 1.06, 0.28, 1.06)
  flowing.add('post', water, 0, 0.28, 0.52, 0.89, 0.035, 0.89)
  flowing.add('timber', water, 0, 0.227, 1.54, 0.487, 0.08, 1.18, 0.09)
  b.add('ring', pearl, 0, 0.247, 0.52, 1.125, 1.125, 0.68, PI / 2)
  for (let j = 0; j < 17; j++) {
    const x = 0.48 * sin(j * 2.77), z = 0.41 + j * 0.028
    flowing.add('petal', '#e1ffed', x, 0.32 + 0.084 * sin(j), z, 0.119, 0.136, 0.116)
  }
  const base = b.build(), spray = lightFixtures(flowing)
  base.position.set(-3.6, 0, -5.66)
  base.add(spray)
  return { base, spray }
}

function tideGarden() {
  const b = new Shapes(), buds = new Shapes()
  b.add('fruit', '#9e6640', 0, 0.108, 0, 1.38, 0.219, 1.06)
  for (let k = 0; k < 15; k++) {
    const a = k * 2.4
    b.add('stone', k % 2 ? '#c08961' : '#fdd493', 1.27 * sin(a), 0.132, 0.905 * cos(a), 0.31, 0.256, 0.285)
    b.add('leaf', k % 3 ? '#70b944' : '#3c8961', 0.72 * sin(a), 0.35, 0.54 * cos(a), 0.198, 0.15, 0.55, 0.42, a)
  }
  for (let k = 0; k < 7; k++) {
    const x = 0.773 * sin(k * 2.4), z = 0.525 * cos(k * 2.4), h = 0.88 - z * 0.32
    buds.beam('#389050', x, 0.32, z, x, h, z, 0.03)
    flower(buds, x, h, z, 0.382, k % 2 ? '#ff9b82' : '#ff4a6e', gold)
  }
  flower(buds, 0, 1.24, 0, 0.525, '#fff4c9', gold)
  const root = b.build(), flowers = buds.build(false)
  root.add(flowers)
  root.position.set(-3.6, 0, 4.75)
  return { root, flowers }
}

export function makeChannels() {
  const root = new T.Group()
  const source = spring(), bed = tideGarden()
  const base = new Shapes()
  root.add(source.base, bed.root)
  const tiles = channels.map(({ x, z }, i) => {
    base.add('post', '#c98762', x, 0.031, z, 1.69, 0.106, 1.69)
    base.add('post', '#ffe0ae', x, 0.092, z, 1.58, 0.053, 1.58)
    for (let j = 0; j < 12; j++) {
      const a = (j + 0.5) * PI / 6
      base.add('timber', '#ffedbf', x + 1.579 * sin(a), 0.102, z + 1.579 * cos(a),
        0.388, 0.134, 0.166, 0, a)
    }
    const tile = new Shapes(), wet = new Shapes()
    for (const a of [0, i === 1 || i === 4 ? PI : PI / 2]) {
      tile.add('box', '#966140', 0.89 * sin(a), 0.117, -0.89 * cos(a), 0.502, 0.024, 1.83, 0, -a)
      wet.add('box', water, 0.89 * sin(a), 0.156, -0.89 * cos(a), 0.496, 0.041, 1.83, 0, -a)
      for (const d of [-1, 1])
        tile.add('timber', '#e1a574', 0.985 * sin(a) + 0.348 * d * cos(a), 0.182, -0.985 * cos(a) + 0.348 * d * sin(a),
          0.194, 0.22, 1.62, 0, -a)
      for (let k = 0; k < 4; k++) {
        const t = 0.44 + k * 0.342
        wet.add('petal', '#c3fff6', t * sin(a) + 0.108 * sin(k), 0.186, -t * cos(a) + 0.123 * cos(k),
          0.06, 0.019, 0.106, 0, -a)
      }
    }
    tile.add('post', '#956044', 0, 0.127, 0, 0.398, 0.033, 0.398)
    wet.add('post', water, 0, 0.166, 0, 0.41, 0.037, 0.41)
    const part = tile.build(false), stream = lightFixtures(wet)
    part.add(stream)
    part.position.set(x, 0, z)
    root.add(part)
    return { part, stream }
  })
  root.add(base.build())
  const focus = new T.Mesh(new T.RingGeometry(1.71, 1.813, 48), new T.MeshBasicMaterial({ color: 0xfffc94 }))
  focus.rotation.x = -PI / 2
  root.add(focus)
  const turns = [...dryGarden]
  let flow = 0, last = 0
  function restore(done: boolean) {
    const settings = done ? wateredGarden : dryGarden
    for (let i = 0; i < tiles.length; i++) {
      turns[i] = settings[i]
      tiles[i].part.rotation.y = -turns[i] * PI / 2
    }
    flow = waterThrough(turns)
    bed.flowers.scale.setScalar(done ? 1 : 0)
    focus.visible = false
  }
  function turn(index: number) {
    turns[index]++
    flow = waterThrough(turns)
    return flow
  }
  function select(index: number) {
    focus.visible = index >= 0
    if (index >= 0) focus.position.set(channels[index].x, 0.131, channels[index].z)
  }
  function update(t: number) {
    const dt = Math.min(t - last, 0.1)
    last = t
    const turnAmount = 1 - Math.exp(-20 * dt)
    for (let i = 0; i < tiles.length; i++) {
      const { part, stream } = tiles[i]
      part.rotation.y += (-turns[i] * PI / 2 - part.rotation.y) * turnAmount
      stream.visible = flow > i
      stream.position.y = 0.015 * sin(4 * t + i)
    }
    source.spray.position.y = 0.019 * sin(6 * t)
    if (flow === tiles.length) {
      const size = Math.min(1, bed.flowers.scale.x + dt * 2.7)
      bed.flowers.scale.setScalar(size)
      bed.flowers.rotation.y = sin(t) * 0.074
    }
  }
  return { kind: 'bay' as const, root, restore, update, turn, select, get flow() { return flow } }
}

export function makeConstellation() {
  const root = new T.Group()
  const floor = new Shapes()
  const gilding = new T.MeshBasicMaterial({ color: '#d5ac89' })
  for (const [r, w] of [[5.55, 0.06], [5.84, 0.039], [2.86, 0.042]]) {
    const ring = new T.Mesh(new T.RingGeometry(r, r + w, 96), gilding)
    ring.rotation.x = -PI / 2
    ring.position.y = 0.021
    root.add(ring)
  }
  const shape = new T.Shape()
  for (let j = 0; j < 10; j++) {
    const a = j * PI / 5, r = j % 2 ? 0.33 : 0.654
    if (!j) shape.moveTo(0, r)
    else shape.lineTo(r * sin(a), r * cos(a))
  }
  shape.closePath()
  const starShape = new T.ExtrudeGeometry(shape, { depth: 0.068, bevelSize: 0.043, bevelThickness: 0.031, bevelSegments: 3 })
  starShape.rotateX(-PI / 2)
  const bright = new T.MeshBasicMaterial({ color: '#ffed92' })
  const guide = new T.MeshBasicMaterial({ color: '#fffeda' })
  const waiting = new T.MeshBasicMaterial({ color: '#9296c9' })
  const nodes = stars.map(({ x, z }, i) => {
    floor.add('post', '#3d3266', x, 0.028, z, 0.924, 0.116, 0.924)
    floor.add('ring', '#e8b65b', x, 0.088, z, 0.993, 0.993, 0.42, PI / 2)
    const ray = new Shapes()
    const glint = new T.Mesh(starShape, bright)
    glint.position.set(x, 0.154, z)
    const next = stars[(i + 1) % stars.length]
    ray.beam('#fff0ac', x, 0.096, z, next.x, 0.096, next.z, 0.059)
    const beam = lightFixtures(ray)
    root.add(glint, beam)
    return { glint, beam }
  })
  root.add(floor.build())
  const whiskers = new Shapes()
  for (const d of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const a = j * PI / 5
      const x = 1.82 * d
      whiskers.beam(pearl, x + 0.708 * cos(a), 0.083, 0.14 + 0.488 * sin(a),
        x + 0.708 * cos(a + PI / 5), 0.083, 0.14 + 0.488 * sin(a + PI / 5), 0.058)
    }
    for (let j = -1; j < 2; j++)
      whiskers.beam('#ffda95', 2.79 * d, 0.077, 1.21 + j * 0.25, 5.12 * d, 0.077, 1.21 + j * 0.828, 0.05)
    whiskers.add('leaf', '#ff8e9c', 0.125 * d, 0.084, 1.17, 0.16, 0.104, 0.287, 0, -0.59 * d)
  }
  const face = lightFixtures(whiskers)
  root.add(face)
  let count = 0
  function restore(done: boolean) {
    count = done ? nodes.length : 0
  }
  function step(index: number) {
    if (count !== index) return false
    count++
    return true
  }
  function update(t: number) {
    face.visible = count === nodes.length
    nodes.forEach(({ glint, beam }, i) => {
      beam.visible = i < count - 1 || face.visible
      const active = i === count
      glint.material = active ? guide : i < count ? bright : waiting
      const size = i < count ? 1 : active ? 0.88 + sin(t * 4) * 0.12 : 0.44
      glint.scale.set(size, size * 0.62, size)
      glint.position.y = active ? 0.36 + 0.14 * sin(t * 4) : 0.168
      glint.rotation.y = active ? 0.2 * sin(t * 2) : 0
    })
  }
  return { kind: 'isle' as const, root, restore, update, step, get count() { return count } }
}
