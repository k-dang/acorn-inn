import * as T from 'three'
import { flower, mushroom } from '../world/garden'
import { Shapes } from '../world/shapes'
import { bridge, dock, lanternBases, snowBase, scopeBase } from '../world/layout'
import { wings } from './progress'

const { sin, cos } = Math
const brass = '#ffb847',
  wood = '#aa6431'
function pier(b: Shapes) {
  for (const sign of [-1, 1]) {
    const x = dock.x + 1.126 * sign
    const z = dock.z - 1.93
    b.add('post', wood, x, 1, z, 0.085, 1.59, 0.085)
    b.add('ring', brass, x, 1.84, z, 0.34, 0.34, 0.3)
    b.add('fruit', '#ffe3dd', x, 1.84, z, 0.21, 0.21, 0.21)
    b.add('leaf', '#fffefa', x - 0.07, 1.96, z + 0.109, 0.056, 0.057, 0.058)
    for (let i = 0; i < 4; i++) {
      const h = 1.42 - 0.19 * i
      b.beam('#fff4cd', x, h, z + i * 0.41, x, h - 0.19, z + (i + 1) * 0.41, 0.022)
      b.add('petal', i % 2 ? '#ff9988' : '#83e3ce', x, h - 0.13, z + i * 0.41, 0.066, 0.086, 0.067)
    }
    b.add('post', brass, x, 0.752, z, 0.202, 0.097, 0.202)
  }
  b.add('fruit', '#fff2fa', dock.x - 1.94, 0.257, dock.z - 1.63, 0.23, 0.23, 0.23)
}
function lanterns(b: Shapes) {
  for (const { x, z } of lanternBases) {
    b.add('post', wood, x, 0.395, z, 0.155, 0.78, 0.155)
    b.add('post', brass, x, 0.713, z, 0.235, 0.13, 0.235)
    b.add('fruit', '#ffeaa0', x, 0.952, z, 0.209, 0.27, 0.209)
    mushroom(b, x, 0.72, z, 0.92)
    b.add('post', '#ffda6d', x, 0.927, z, 0.177, 0.36, 0.177)
  }
}
function blossoms(b: Shapes) {
  for (const side of [-1, 1]) {
    const z = bridge.z + side * 1.07
    for (let i = -6; i <= 6; i++) {
      const x = bridge.x + i * 0.309
      const top = 1.09 + 0.18 * Math.cos(i * 0.51)
      b.add('leaf', i % 2 ? '#6d992d' : '#9abe3c', x, top - 0.18, z, 0.233, 0.193, 0.174)
      flower(b, x, top - 0.094, z + 0.122, i % 2 ? 0.207 : 0.169, i % 3 ? '#ffaabb' : '#fff2ea', brass, 1.03)
    }
  }
}
function snowman(b: Shapes) {
  const snow = '#fffdfb'
  b.add('fruit', snow, 0, 0.55, 0, 0.614, 0.626, 0.598)
  b.add('fruit', snow, 0, 1.354, 0, 0.513, 0.508, 0.501)
  b.add('ring', '#c83327', 0, 0.995, 0, 0.487, 0.487, 0.67, Math.PI * 0.5)
  b.add('timber', '#d33a2d', -0.24, 0.795, 0.494, 0.216, 0.512, 0.108, 0.4, -0.48, -0.21)
  for (const side of [-1, 1]) {
    b.add('leaf', '#442927', side * 0.189, 1.43, 0.448, 0.044, 0.067, 0.045)
    b.add('leaf', '#ffad97', side * 0.281, 1.315, 0.417, 0.076, 0.046, 0.028)
    b.beam(wood, side * 0.42, 0.56, 0, side * 0.932, 1.064, 0.07, 0.052)
    b.add('leaf', '#cc4645', side * 0.92, 1.084, 0.07, 0.126, 0.168, 0.109, 0, 0, -side * 0.46)
  }
  b.add('pine', '#ff923d', 0, 1.351, 0.613, 0.087, 0.39, 0.087, Math.PI * 0.5)
  for (let i = 0; i < 3; i++)
    b.add('leaf', '#543624', 0, 0.294 + i * 0.213, 0.599 - 0.055 * Math.abs(1 - i), 0.059, 0.063, 0.059)
  b.add('post', '#214960', 0, 1.787, 0, 0.553, 0.063, 0.553)
  b.add('post', '#214960', 0, 2.03, 0, 0.334, 0.5, 0.334)
  b.add('post', '#e64f3d', 0, 1.898, 0, 0.342, 0.115, 0.342)
}
function telescope(b: Shapes) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.49
    b.beam(wood, 0.535 * sin(a), 0.04, 0.535 * cos(a), 0, 1.23, 0, 0.058)
    b.add('leaf', brass, 0.535 * sin(a), 0.055, 0.535 * cos(a), 0.083, 0.086, 0.085)
  }
  const pitch = 1.01,
    yaw = -1.0
  const tube = (at: number, r: number, h: number, color: string) => {
    b.add(
      'post',
      color,
      at * sin(yaw) * sin(pitch),
      1.35 + at * cos(pitch),
      at * cos(yaw) * sin(pitch),
      r,
      h,
      r,
      pitch,
      yaw,
    )
  }
  tube(0, 0.196, 1.52, '#234568')
  tube(0.39, 0.233, 0.75, '#31587e')
  tube(-0.68, 0.221, 0.21, brass)
  tube(0.015, 0.255, 0.105, brass)
  tube(0.77, 0.287, 0.186, brass)
  tube(0.869, 0.23, 0.022, '#b2f7fa')
  tube(-0.859, 0.12, 0.24, '#233753')
  b.add('fruit', brass, 0, 1.18, 0.017, 0.191, 0.181, 0.196)
}

const gifts = [
  { id: 'baths', note: 'Pearl lanterns now mark the pier.', build: pier, x: 0, z: 0 },
  { id: 'hollow', note: 'Mushroom lamps line the path to the sea.', build: lanterns, x: 0, z: 0 },
  { id: 'tea', note: 'Pink blossoms now trail along the bridge.', build: blossoms, x: 0, z: 0 },
  { id: 'snow', note: 'Fig built a snowman beside the bakery.', build: snowman, ...snowBase },
  { id: 'moon', note: 'Nova left a telescope above the beach.', build: telescope, ...scopeBase },
]
export function giftNote(id: string) {
  return gifts.find((gift) => gift.id === id)?.note ?? 'Maple has fresh buns across the bridge.'
}

export function makeGifts() {
  const root = new T.Group()
  const pieces = gifts.map((gift) => {
    const b = new Shapes()
    gift.build(b)
    const art = b.build(false)
    art.position.set(gift.x, gift.build === blossoms || gift.build === pier ? 0 : 0.119, gift.z)
    art.traverse((obj) => {
      obj.receiveShadow = false
    })
    root.add(art)
    return { art, at: wings.find((w) => w.id === gift.id)!.at }
  })
  return {
    root,
    restore: (total: number) => {
      for (const p of pieces) p.art.visible = p.at <= total
    },
  }
}
