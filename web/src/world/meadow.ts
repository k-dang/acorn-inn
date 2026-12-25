import * as T from 'three'
import { harvestAt, hasDone } from '../game/meadow'
import type { Save } from '../game/progress'
import { makeResident } from '../characters/residents'
import { flower, strawberry } from './garden'
import { distance, point, pointSegment, randomSequence, type Point } from './layout'
import { can, greenhouse, home, meadowPaths, meadowTrees, patch, pip, pond, pondEdge, windmill } from './meadow-layout'
import { berryBeds, flourMill, glasshouse, trailSign, wateringCan } from './meadow-landmarks'
import { makeTerrain, type Shade } from './terrain'
import { cullScenery, Shapes } from './shapes'
import { gardenBreeze } from './effects'

const { PI, cos, sin } = Math
const cream = '#fff6d7', gold = '#ffbb25', green = '#578a40', pink = '#fd96a2'

function orchard(shades: Shade[]) {
  const b = new Shapes(), border = new Shapes(), floor = new Shapes()
  const rng = randomSequence(1776)
  function tree(x: number, z: number, s: number, rose: boolean, far: boolean) {
    const crown = far ? border : b
    const colors = rose ? ['#df7882', '#ff9c9a', '#ffb1ac', '#ffc6ad'] :
      ['#458856', '#72a448', '#93bf43', '#afcd49']
    crown.add('stem', '#986231', x, 1.15 * s, z, 0.34 * s, 2.34 * s, 0.34 * s)
    crown.add('leaf', colors[0], x, 2.142 * s, z, 1.72 * s, 1.25 * s, 1.676 * s)
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4
      const r = i < 8 ? 1.231 : i < 13 ? 0.868 : 0.372
      const h = i < 8 ? 2 : i < 13 ? 2.78 : 3.36
      const color = colors[(i < 8 ? 0 : i < 13 ? 1 : 2) + Math.round(rng())]
      crown.add(far ? 'petal' : 'leaf', color, x + s * r * sin(a), (h + 0.28 * rng()) * s, z + s * r * cos(a),
        0.775 * s, 0.841 * s, 0.872 * s, 0.59, a)
    }
    if (far) return
    shades.push([x, z, s * 2.15, s * 1.97, 0.38], [x, z, s * 0.88, s * 0.68, 0.56])
    for (const side of [-1, 1])
      b.beam('#986231', x, 1.01 * s, z, x + side * s, 2.25 * s, z + 0.17 * s, 0.187 * s)
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4, h = 2.91 + 0.736 * sin(a)
      const xx = x + 1.258 * s * cos(a), zz = z + s * (1.526 - 0.734 * sin(a) - 0.367 * Math.abs(cos(a)))
      if (rose) flower(b, xx, h * s, zz, 0.293 * s, '#ffe9dc', gold, 1)
      else {
        b.add('fruit', k % 2 ? '#f55739' : '#ff7837', xx, h * s, zz, 0.298 * s, 0.313 * s, 0.301 * s)
        b.add('leaf', '#4f9137', xx + 0.106 * s, (h + 0.285) * s, zz, 0.207 * s, 0.069 * s, 0.129 * s, 0, 0.33, 0.36)
      }
    }
  }
  for (const [i, [x, z, size]] of meadowTrees.entries()) tree(x, z, size, i % 3 !== 1, false)
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      for (let z = -8; z < 12; z += 3.2 + rng())
        tree(side * (13.73 + i * 3.33 + rng()), z, 0.96 + rng() * 0.61, rng() < 0.26, true)
      for (let x = -25; x <= 25; x += 3.47 + rng())
        tree(x, (side === -1 ? -10.72 : 13.96) + side * (i * 3.32 + rng()),
          0.93 + rng() * 0.62, rng() < 0.25, true)
    }
  }
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? -1 : 1
    border.add('leaf', ['#73aa57', '#91bf60', '#b4d660'][i % 3], rng() * 55 - 27, -2.1, side * (29 + rng() * 3),
      9 + rng() * 6, 5 + rng() * 4, 9 + rng() * 5)
  }
  for (const side of [-1, 1]) {
    for (let i = -6; i <= 6; i++) {
      const x = i * 1.91, z = side === -1 ? -8.21 : 10.76
      b.add('post', '#c8874b', x, 0.522, z, 0.126, 1.044, 0.126)
      b.add('post', cream, x, 1.066, z, 0.133, 0.062, 0.133)
      if (i > -6) for (const y of [0.37, 0.788])
        b.add('timber', '#f7d599', x - 0.955, y, z, 1.94, 0.152, 0.096)
    }
  }
  // Low berry hedges around the edge of the clearing.
  for (let i = 0; i < 78; i++) {
    const x = i < 40 ? (i % 2 ? 12.29 : -12.29) : (i % 19) * 1.32 - 11.74
    const z = i < 40 ? (i % 20) * 1.04 - 8.55 : i < 59 ? -8.76 : 11.18
    if (x < -11 && Math.abs(z - 2.43) < 1.16) continue
    const size = 0.57 + rng() * 0.58
    for (let j = 0; j < 6; j++) {
      const a = j * PI / 3
      b.add('leaf', ['#579340', '#72a53d', '#94bf39'][j % 3],
        x + 0.427 * cos(a), 0.362 * size, z + 0.427 * sin(a), 0.566 * size, 0.528 * size, 0.547 * size)
    }
    if (i % 2) strawberry(b, x, size * 0.78, z + 0.65, 0.23)
    else flower(b, x, size * 0.88, z + 0.45, 0.223, cream, gold)
    shades.push([x, z, 1.38 * size, 1.22 * size, 0.44])
  }
  for (let i = 0; i < 1320; i++) {
    const x = rng() * 26 - 13, z = rng() * 19.8 - 8.6, p = point(x, z)
    if (pondEdge(x, z) < 0.32 || distance(p, pip) < 1.45 ||
        distance(p, windmill) < 1.71 || Math.abs(x - greenhouse.x) < 3.14 && Math.abs(z - greenhouse.z) < 2.37 ||
        Math.abs(x - patch.x) < 2.92 && Math.abs(z - patch.z) < 1.87) continue
    if (meadowPaths.some(path => path.some((q, j) => j > 0 && pointSegment(p, path[j-1], q) < 1.066))) continue
    const size = 0.45 + rng() * 0.86
    const color = rng() < 0.46 ? '#7dac3c' : '#5fa443'
    for (let j = 0; j < 3; j++) {
      const a = j * 2.094 + i
      floor.add('petal', color, x + sin(a) * 0.137 * size, 0.089 * size, z + cos(a) * 0.137 * size,
        0.099 * size, 0.059 * size, 0.174 * size, -0.537, a)
    }
    if (rng() < 0.49) {
      const color = [cream, cream, pink, '#ffbc3b'][i % 4]
      flower(floor, x, size * 0.226, z, (0.132 + rng() * 0.088) * size, color, '#ffad19')
      shades.push([x, z, size * 0.35, size * 0.29, 0.3])
    }
  }
  return [b.build(), floor.build(false), border.build(false)]
}

function lilyPond(shades: Shade[]) {
  const b = new Shapes()
  for (let i = -3; i <= 3; i++) {
    const x = pond.x + i * 0.924, z = pond.z + 0.064 * cos(i * 1.43)
    b.add('post', '#958772', x, -0.191, z, 0.456, 0.458, 0.595, 0, 0.062 * sin(i))
    b.add('post', i % 2 ? '#e1c9a3' : '#d5c3a6', x, 0.021, z, 0.454, 0.122, 0.59, 0, 0.062 * sin(i))
  }
  for (let i = 0; i < 28; i++) {
    const a = i * PI / 14
    const x = pond.x + 3.067 * sin(a), z = pond.z + 2.474 * cos(a)
    if (Math.abs(z - pond.z) < 0.98) continue
    const y = -0.183
    if (i % 3 === 1) {
      b.add('stone', '#afa285', x, 0, z, 0.44, 0.36, 0.416, 0.21, a, 0.12)
      shades.push([x, z, 0.69, 0.63, 0.56])
    } else {
      for (let j = -1; j <= 1; j++) {
        const h = 0.52 + 0.273 * cos(i + j)
        b.add('leaf', j ? '#73a542' : green, x + j * 0.154, 0.113, z, 0.138, h, 0.142, 0, 0, -j * 0.42)
        if (i % 4) continue
        b.add('stem', green, x + j * 0.183, 0.292, z, 0.028, 1.14, 0.028)
        b.add('leaf', '#b26c35', x + j * 0.183, 0.844, z, 0.067, 0.197, 0.067)
      }
    }
    if (i % 2 || Math.abs(cos(a)) < 0.59) continue
    const px = pond.x + 1.89 * sin(a), pz = pond.z + 1.69 * cos(a)
    b.add('post', '#60a44e', px, y, pz, 0.399, 0.049, 0.362)
    if (i % 4 === 0) flower(b, px, -0.08, pz, 0.247, '#ff9cb7', '#ffde5b', 0.28)
  }
  const frog = new Shapes()
  frog.add('fruit', '#74af4a', 0, 0.19, 0, 0.34, 0.239, 0.268)
  frog.add('leaf', '#f6e6a1', 0, 0.118, 0.136, 0.25, 0.146, 0.136)
  for (const side of [-1, 1]) {
    frog.add('leaf', '#629743', side * 0.276, 0.07, 0.03, 0.127, 0.096, 0.222)
    frog.add('fruit', '#83bf53', side * 0.179, 0.382, 0.056, 0.126, 0.127, 0.123)
    frog.add('leaf', '#30261f', side * 0.179, 0.434, 0.133, 0.064, 0.064, 0.064)
    frog.add('petal', cream, side * 0.179 - 0.016, 0.47, 0.179, 0.018, 0.018, 0.018)
  }
  return { bank: b.build(), jug: wateringCan(false), frog: frog.build(false) }
}

export function makeMeadow() {
  const scene = new T.Scene()
  scene.background = new T.Color('#fdebc2')
  scene.fog = new T.Fog('#fff0d4', 47, 68)
  const shades: Shade[] = [
    [greenhouse.x, greenhouse.z, 4.46, 3.43, 0.72],
    [windmill.x, windmill.z, 2.93, 2.58, 0.75],
    [patch.x, patch.z, 4.07, 2.38, 0.61],
    [home.x, home.z, 1.36, 0.96, 0.56],
  ]
  const house = glasshouse(), mill = flourMill(), beds = berryBeds(), pool = lilyPond(shades)
  const scenery = new T.Group()
  const trees = orchard(shades)
  scenery.add(...trees, trailSign(home, true), pool.bank)
  function place(at: Point, ...parts: T.Group[]) {
    for (const part of parts) {
      part.position.x += at.x
      part.position.z += at.z
      scenery.add(part)
    }
  }
  place(greenhouse, ...Object.values(house))
  place(windmill, ...Object.values(mill))
  place(patch, ...Object.values(beds))
  place(can, pool.jug)
  scene.add(pool.frog)
  const cat = makeResident('pip')
  cat.root.rotation.y = -0.24
  cat.root.scale.setScalar(1.047)
  const breeze = gardenBreeze()
  scene.add(scenery, cat.root, breeze.petals, breeze.wings)
  const water = makeTerrain(scene, shades, { paths: meadowPaths, bank: pondEdge, coastal: false })
  const fit = cullScenery(trees)
  let rotation = 0.57, last = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function restore(state: Save, picnic = false) {
    const place = picnic ? point(patch.x + 3.58, 2.07) : pip
    cat.root.position.set(place.x, 0, place.z)
    const fixed = hasDone(state, 'mend'), running = hasDone(state, 'mill')
    const watered = hasDone(state, 'water')
    const ripe = !picnic && watered && state.total >= harvestAt
    const filled = hasDone(state, 'fill')
    const changed = house.fixed.visible !== fixed || mill.flour.visible !== running ||
      beds.fruit.visible !== ripe || beds.blooms.visible !== watered || pool.frog.visible !== filled
    house.old.visible = !fixed
    house.fixed.visible = fixed
    mill.tied.visible = !running
    mill.flour.visible = running
    beds.leaves.scale.y = watered ? 1 : 0.72
    beds.blooms.visible = watered
    beds.fruit.visible = ripe
    pool.jug.visible = !filled
    pool.frog.visible = filled
    return changed
  }
  function update(t: number, camera: T.OrthographicCamera, shadows: boolean, cheering: number) {
    if (mill.flour.visible && !reduced.matches) rotation -= Math.min(0.1, t - last) * 0.41
    last = t
    mill.rotor.rotation.z = rotation
    pool.frog.position.set(pond.x, -0.139, pond.z - 1.69)
    pool.frog.scale.y = reduced.matches ? 1 : 1 + 0.058 * sin(t * 3.9)
    cat.update(t, cheering)
    water(t)
    if (!reduced.matches) breeze.update(t)
    else breeze.petals.visible = breeze.wings.visible = false
    fit(camera, shadows)
  }
  return { scene, scenery, update, restore }
}
