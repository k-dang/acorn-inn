import { Shapes } from './shapes'
import { Shade } from './terrain'
import { bridge, dock, ground, river, halfWidth, randomSequence, coast, edge } from './layout'
import { flower } from './garden'

function shell(b: Shapes, x: number, y: number, z: number, s: number) {
  for (let j = -3; j <= 3; j++) {
    const a = 0.243 * j
    b.add(
      'leaf',
      j % 2 ? '#ff9e84' : '#ffc4a0',
      x + Math.sin(a) * 0.32 * s,
      y + 0.093 * s,
      z - Math.cos(a) * 0.32 * s,
      0.105 * s,
      0.138 * s,
      (0.4 - 0.015 * Math.abs(j)) * s,
      0.22,
      -a,
    )
  }
  b.add('leaf', '#ffb496', x, y + 0.06 * s, z + 0.03 * s, 0.2 * s, 0.09 * s, 0.09 * s)
}

export function rowboat() {
  const boat = new Shapes()
  const wood = '#df9a52'
  for (let i = -6; i <= 6; i++) {
    const w = 0.83 * (1 - (i / 7.43) ** 2)
    const z = i * 0.257
    boat.add('timber', '#ffcf87', 0, 0.08, z, w * 2, 0.11, 0.244)
    for (const sign of [-1, 1]) {
      const yaw = Math.atan(0.116 * i * sign)
      boat.add('timber', '#288f94', sign * w, 0.065, z, 0.146, 0.34, 0.356, 0, -yaw, sign * -0.14)
      boat.add('timber', '#fff2cf', sign * (w + 0.035), 0.29, z, 0.177, 0.19, 0.377, 0, -yaw, sign * -0.19)
      boat.add('timber', wood, sign * (w + 0.063), 0.395, z, 0.181, 0.059, 0.386, 0, -yaw)
    }
  }
  for (const sign of [-1, 1]) {
    boat.add('timber', '#fff4de', 0, 0.18, sign * 1.68, 0.57, 0.42, 0.11)
    boat.add('timber', wood, 0, 0.4, sign * 1.68, 0.64, 0.065, 0.18)
    boat.add('timber', '#bd763c', 0, 0.315, sign * 0.73, 1.47, 0.095, 0.345)
    boat.beam('#edbc70', -0.005, 0.37, 0.99 * sign, 0.92 * sign, 0.466, -0.77 * sign, 0.057)
    boat.add('timber', '#d59045', 0.914 * sign, 0.49, -0.77 * sign, 0.21, 0.081, 0.64, 0, -0.49)
  }
  const hull = boat.build(false)
  hull.rotation.y = -1.19
  return hull
}
export function riverbank(shades: Shade[]) {
  const hard = new Shapes(),
    soft = new Shapes()
  const rng = randomSequence(2929)
  const rock = ['#b9a687', '#a69581', '#d8c5a0', '#b4a38c', '#a89e8b']
  for (const side of [-1, 1]) {
    for (let z = -22; z < 11.1; ) {
      const r = 0.32 + rng() * 0.34
      const x = river(z) + side * (halfWidth(z) - 0.014)
      if (z < coast(x) - 1.53) {
        hard.add(
          'stone',
          rock[Math.floor(rng() * 5)],
          x,
          -0.19,
          z,
          r,
          r * (0.71 + rng() * 0.51),
          r * 1.24,
          0.07,
          rng() * 2,
          0.09,
        )
        shades.push([x, z, 1.42 * r, r * 1.57, 0.55])
      }
      const rate = Math.abs(river(z + 0.02) - river(z)) / 0.02
      z += (r * (1.25 + 0.26 * rng())) / Math.sqrt(1 + rate * rate)
    }
  }
  for (let i = 0; i < 15; i++) {
    const z = -12 + rng() * 21.48
    if (Math.abs(z - bridge.z) < 2.2) continue
    const x = river(z) + 0.7 * (rng() - 0.5) * halfWidth(z)
    const r = 0.16 + rng() * 0.2
    soft.add('post', '#83be43', x, -0.23, z, r, 0.044, r)
    soft.add('post', '#aad14d', x - 0.33, -0.228, z + 0.22, r * 0.64, 0.048, r * 0.64)
    if (i % 3 === 0) flower(soft, x, -0.13, z, 0.19, '#ffebdf', '#f99d42', 0.28)
  }
  const planks = ['#efaf64', '#efb56c', '#e8a65d', '#f2ba74']
  const post = (x: number, y: number, z: number, r: number, h: number) => {
    hard.add('post', '#bd773c', x, y + h / 2, z, r, h, r)
    hard.add('post', '#ffdda2', x, y + h, z, r, 0.045, r)
    hard.add('post', '#d59857', x, y + h + 0.025, z, r * 0.71, 0.02, r * 0.71)
    hard.add('post', '#f4bf73', x, y + h + 0.04, z, r * 0.42, 0.018, r * 0.42)
  }
  for (let i = -7; i <= 7; i++) {
    const x = bridge.x + i * 0.32,
      y = ground(x, bridge.z),
      rz = -Math.atan(0.136 * i * 0.32)
    hard.add('timber', planks[(i + 7) % 4], x, y - 0.098, bridge.z, 0.322, 0.19, 2.19, 0, 0, rz)
    for (const sign of [-1, 1]) {
      const z = bridge.z + sign * 1.014
      hard.add('box', '#98502b', x, y - 0.254, z, 0.35, 0.29, 0.15, 0, 0, rz)
      hard.add('timber', '#d28642', x, y + 0.504, z, 0.343, 0.224, 0.134, 0, 0, rz)
      hard.add('timber', '#ffd593', x, y + 0.65, z, 0.344, 0.08, 0.17, 0, 0, rz)
      if (i % 3 === 0) post(x, y - 0.58, z, 0.133, 1.397)
    }
  }
  for (let i = 0; i < 12; i++) {
    const z = dock.z + (i - 5.5) * 0.351
    hard.add('timber', planks[i % 4], dock.x, 0.044, z, 2.36, 0.16, 0.344)
    for (const side of [-1, 1]) {
      if (i % 5 === 0) {
        const x = dock.x + side * 1.132
        post(x, -0.5, z, 0.18, 1.26)
        for (let j = 0; j < 3; j++)
          hard.add('ring', '#ffdfa2', x, 0.289 + 0.057 * j, z, 0.219, 0.219, 0.197, 1.571)
      }
      hard.add('post', '#93552a', dock.x + side * 0.884, 0.13, z, 0.031, 0.021, 0.031)
    }
  }
  for (let i = -18; i < 18; i += rng() * 0.78 + 0.42) {
    if (Math.abs(i - dock.x) < 1.45) continue
    const z = coast(i) - rng() * 1.47 - 0.36
    if (edge(i, z) < 0.2) continue
    const s = 0.066 + rng() * 0.197
    hard.add('stone', '#ceaa7a', i, ground(i, z), z, s * 1.23, s * 0.66, s, 0.19, rng() * 3, 0)
    shades.push([i, z, s * 1.54, s * 1.42, 0.33])
  }
  for (const x of [-12, -7, -3, 1.19, 5.54, 14.1]) shell(hard, x, 0, coast(x) - 1.29, 0.79)
  shell(hard, dock.x - 1.91, 0.04, dock.z - 1.48, 1.27)
  const boat = rowboat()
  return {
    pieces: [hard.build(), soft.build(false), boat],
    update(t: number) {
      boat.position.set(
        dock.x + 2.38,
        -0.173 + 0.048 * Math.sin(t * 1.3),
        dock.z + 2.63 + Math.sin(0.74 * t) * 0.095,
      )
      boat.rotation.z = 0.056 * Math.cos(t * 1.26)
      boat.rotation.x = 0.036 * Math.sin(t * 0.94)
    },
  }
}
