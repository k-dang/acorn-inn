import * as T from 'three'
import type { Island } from '../game/album'
import { makeResident } from '../characters/residents'
import { flower } from './garden'
import { lantern, lightFixtures } from './interior'
import { islandEdge } from './island-layout'
import { randomSequence } from './layout'
import { rowboat } from './river'
import { Shapes } from './shapes'
import { makeTerrain, type Shade } from './terrain'
import { shell } from './treasures'
import { makeChannels, makeConstellation, star } from './puzzles'

const { sin, cos, PI } = Math
const gold = '#ffc454', cream = '#ffedbe'
function palm(b: Shapes, x: number, z: number, s: number) {
  const sign = x < 0 ? -1 : 1
  for (let j = 0; j < 9; j++) {
    b.add('stem', j % 2 ? '#965738' : '#b26a36', x + sign * j * j * 0.01 * s, s * (0.16 + j * 0.33), z,
      (0.367 - j * 0.011) * s, 0.43 * s, (0.367 - j * 0.011) * s, 0, 0, -sign * 0.158)
  }
  x += 0.68 * sign * s
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4
    const green = ['#438c54', '#83bd3e', '#a9cd44'][i % 3]
    for (let j = 0; j < 6; j++) {
      const r = (0.32 + j * 0.318) * s
      const h = (3.11 + 0.65 * (i % 2) + 0.56 * sin(j * 0.67) - 0.086 * j) * s
      b.add('leaf', green, x + r * sin(a), h, z + r * cos(a), (0.33 - 0.03 * j) * s, 0.153 * s, 0.591 * s,
        (j - 2) * 0.36, a)
    }
  }
  for (let i = -1; i <= 1; i++)
    b.add('fruit', '#db7726', x + i * 0.414 * s, (2.62 + Math.abs(i) * 0.186) * s, z + 0.342 * s,
      0.309 * s, 0.376 * s, 0.309 * s, 0, 0, i * 0.33)
}

function observatory(b: Shapes, lit: Shapes) {
  const z = -6.13
  b.add('post', '#6f609c', 0, 1.15, z, 1.92, 2.3, 1.92)
  b.add('post', '#43367c', 0, 2.26, z, 2.11, 0.32, 2.11)
  b.add('post', gold, 0, 2.43, z, 2.07, 0.094, 2.07)
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.41
    const x = sin(a) * 1.897, p = z + cos(a) * 1.897
    b.add('timber', '#362e6c', x, 1.19, p, 0.53, 1.46, 0.17, 0, a)
    lit.add('timber', '#ffcd86', x, 1.24, p, 0.374, 1.17, 0.213, 0, a)
    b.add('timber', '#44345e', x, 1.36, p, 0.53, 0.063, 0.256, 0, a)
  }
  b.add('fruit', '#378ab0', 0, 2.47, z, 1.91, 1.75, 1.91)
  for (let j = 0; j < 6; j++) {
    const h = j * 0.27
    const w = 1.915 * Math.sqrt(1 - (h / 1.75) ** 2)
    b.add('ring', '#8ec8cb', 0, 2.47 + h, z, w * 1.02, w * 1.02, 0.28, PI / 2)
  }
  b.add('leaf', '#2b2b5f', 0, 4.166, z, 0.59, 0.146, 0.59)
  b.beam('#ae7541', 0, 4.11, z, 0.11, 4.83, z, 0.103)
  star(lit, '#fff0a2', 0.114, 4.96, z, 0.55)
  const scope = new T.Group()
  const brass = new Shapes()
  for (const [x, r, w, c] of [[0, 0.42, 1.57, '#655386'], [0.79, 0.54, 0.33, gold],
    [1.24, 0.638, 0.71, '#7258a8'], [1.63, 0.717, 0.24, gold], [1.76, 0.57, 0.06, '#14355d']] as const)
    brass.add('post', c, x, 0, 0, r, w, r, 0, 0, -PI / 2)
  scope.add(brass.build(false))
  scope.position.set(1.28, 3.62, z + 0.167)
  scope.rotation.set(0, -0.724, 0.55, 'YXZ')
  return scope
}

function scenery(scene: T.Scene, moon: boolean, shades: Shade[]) {
  const decor = new Shapes(), lit = new Shapes(), rand = randomSequence(2761)
  if (moon) scene.add(observatory(decor, lit))
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const x = (moon ? 6.04 + 1.12 * i : 5.34 + 1.62 * i) * side, z = -4.05 + 1.91 * i
      const scale = (1.16 - 0.37 * i) * (moon ? 0.896 : side === 1 ? 1.15 : 0.92)
      shades.push([x, z, 1.2, 0.94, 0.44])
      if (moon) {
        decor.add('post', '#854a55', x, 0.74, z, 0.28, 1.48, 0.28)
        for (let j = 0; j < 4; j++) {
          const w = (1.33 - j * 0.186) * scale
          const h = (1.52 + j * 0.78) * scale
          decor.add('pine', ['#393673', '#535494', '#8273b4', '#a696de'][j], x, h, z, w, 2.19 * scale, w)
          for (let k = 0; k < 7; k++) {
            const a = 2 * k * PI / 7 + j
            lit.add('fruit', k % 2 ? '#ffdc8a' : '#ffa2dc', x + 0.84 * w * sin(a), h - 0.64 * scale, z + 0.84 * w * cos(a), 0.066, 0.079, 0.066)
          }
        }
        star(lit, '#ffef9d', x, 4.92 * scale, z, 0.36 * scale)
      } else palm(decor, x, z, scale)
    }
    for (let j = 0; j < 9; j++) {
      const x = side * 1.14
      const z = 5.68 + j * 0.385
      if (side === 1) decor.add('timber', moon ? '#846181' : '#cf8a4f', 0, -0.06, z, 2.27, 0.21, 0.378)
      decor.add('post', '#733947', x * 0.81, 0.069, z, 0.04, 0.041, 0.04)
      if (j % 4) continue
      decor.add('post', '#975932', x, 0, z, 0.173, 1.4, 0.173)
      decor.add('post', gold, x, 0.64, z, 0.187, 0.105, 0.187)
      if (!j || j === 8) lantern(decor, lit, x, 0.69, z, 0.195)
    }
    decor.beam(cream, side * 0.44, 0.088, 7.38, 0, 0.089, 7.82, 0.068)
    for (let i = 0; i < 47; i++) {
      const a = i * PI / 44
      const x = side * (7.31 + rand() * 0.62) * sin(a)
      const z = -6.9 * cos(a)
      if (Math.abs(x) < 1.88 || islandEdge(x, z) < 0.03) continue
      const r = 0.18 + rand() * 0.41
      decor.add('stone', moon ? '#7063a7' : i % 2 ? '#d7966d' : '#f5c37f', x, 0.08, z, r, 0.68 * r, 1.12 * r, 0, a)
      if (i % 3) {
        for (let j = 0; j < 5; j++)
          decor.add('leaf', moon ? '#56418a' : '#58a965', x + sin(j * 1.25) * r, r * 0.51, z + cos(j * 1.25) * r,
            r * 0.37, r * 0.82, r * 0.38, 0.76, j * 1.25)
        flower(decor, x, 1.27 * r, z, 0.39, moon ? '#ffbbec' : i % 2 ? '#ff6859' : cream, gold)
      } else if (!moon) shell(decor, x, r * 0.85, z, 0.78)
    }
  }
  for (let i = 0; i < 110; i++) {
    const x = 32 * rand() - 16, z = 49 * rand() - 24
    if (islandEdge(x, z) > -1.52 || (Math.abs(x) < 5 && z > 0 && z < 10.4)) continue
    if (moon) {
      const r = 0.034 + 0.142 * rand()
      star(lit, i % 3 ? '#fffbd4' : '#98edff', x, -0.19, z, r)
    } else {
      const r = 0.18 + 0.5 * rand()
      decor.add('stone', i % 2 ? '#81716c' : '#b49077', x, -0.285, z, r, r * 0.84, r * 1.45, 0.15, rand() * 4)
      if (i % 3 === 0) decor.add('leaf', '#69ab46', x, 0.54 * r - 0.1, z, r * 0.84, 0.19, r)
    }
  }
  scene.add(decor.build(), lightFixtures(lit))
}

export function makeIsland(id: Island) {
  const moon = id === 'isle'
  const scene = new T.Scene()
  scene.background = new T.Color(moon ? '#23194e' : '#77cce5')
  const shades: Shade[] = []
  scenery(scene, moon, shades)
  const tide = makeTerrain(scene, shades, { bank: islandEdge, coastal: false, paths: [], island: id })
  const puzzle = moon ? makeConstellation() : makeChannels()
  const boat = rowboat()
  const friend = makeResident(moon ? 'moon' : 'baths')
  friend.root.position.set(4.35, 0, 4.63)
  friend.root.rotation.y = -0.424
  const light = new T.PointLight(moon ? '#ffc494' : '#ffeeaa', moon ? 19 : 6, 11)
  light.position.set(0, 3.55, -2)
  scene.add(boat, friend.root, puzzle.root, light)
  return {
    scene, puzzle,
    update(t: number) {
      tide(t)
      puzzle.update(t)
      friend.update(t)
      boat.position.set(2.36, -0.17 + 0.027 * sin(t * 1.4), 8.57 + 0.093 * sin(0.87 * t))
      boat.rotation.z = 0.057 * sin(t)
      boat.rotation.x = 0.037 * cos(t)
    },
  }
}
