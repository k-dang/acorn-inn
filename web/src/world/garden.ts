import { Shapes } from './shapes'
import {
  orchard,
  bakery,
  bridge,
  pedestals,
  lanternBases,
  trees,
  stones,
  edge,
  fence,
  inn,
  point,
  randomSequence,
  trailDistance,
  distance,
} from './layout'
import { Shade } from './terrain'
const { sin, cos, PI } = Math
const tau = 2 * PI
const leafColors = ['#689437', '#88b639', '#99c63e', '#bbd847', '#91bb31']
const pinks = ['#ef8291', '#ff9ca5', '#fca8b1', '#ffc0b7', '#ffa8ae']
const daisies = ['#fffdf1', '#fff8ea', '#fffbe0', '#fff0dc']

export function flower(
  bits: Shapes,
  x: number,
  y: number,
  z: number,
  size: number,
  color: string,
  center: string,
  tilt = 0.63,
) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    bits.add(
      'petal',
      color,
      x + cos(a) * size * 0.57,
      y + sin(a) * size * 0.57 * sin(tilt),
      z - sin(a) * size * 0.57 * cos(tilt),
      0.41 * size,
      0.28 * size,
      0.42 * size,
      tilt,
      0,
    )
  }
  bits.add(
    'petal',
    center,
    x,
    y + size * 0.24 * cos(tilt),
    z + size * 0.24 * sin(tilt),
    size * 0.4,
    size * 0.34,
    size * 0.4,
  )
}

export function strawberry(bits: Shapes, x: number, y: number, z: number, r: number) {
  bits.add('fruit', '#f44c3c', x, y, z, r, r * 1.16, r)
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    bits.add(
      'petal',
      '#73a936',
      x + 0.42 * r * sin(a),
      y + 1.04 * r,
      z + 0.42 * r * cos(a),
      r * 0.3,
      r * 0.14,
      r * 0.7,
      0.21,
      a,
    )
    const b = (i - 2) * 0.56
    bits.add(
      'bud',
      '#ffe294',
      x + 0.94 * r * sin(b),
      y + (i % 2 ? 0.23 : -0.25) * r,
      z + 0.98 * r * cos(b),
      r * 0.07,
      r * 0.13,
      r * 0.07,
    )
  }
}
export function mushroom(bits: Shapes, x: number, y: number, z: number, s: number) {
  bits.add('post', '#ffe7bd', x, y + 0.23 * s, z, 0.15 * s, 0.46 * s, 0.15 * s)
  bits.add('leaf', '#fff2c7', x, y + 0.39 * s, z, 0.39 * s, 0.14 * s, 0.39 * s)
  bits.add('fruit', '#e84d37', x, y + 0.51 * s, z, 0.415 * s, 0.3 * s, 0.415 * s)
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6
    bits.add(
      'petal',
      '#fff7cb',
      x + sin(a) * 0.283 * s,
      y + 0.73 * s,
      z + cos(a) * 0.283 * s,
      s * 0.078,
      s * 0.032,
      s * 0.063,
      0.61,
      a,
    )
  }
}

export function garden(shades: Shade[]) {
  const rng = randomSequence(1831)
  const pick = (palette: string[]) => palette[Math.floor(rng() * palette.length)]
  const fruitTrees: Shapes[] = [],
    grove = new Shapes(),
    floor = new Shapes(),
    border = new Shapes()
  function bush(x: number, y: number, z: number, s: number, fruit = false) {
    grove.add('leaf', '#68953c', x, y + 0.27 * s, z, s * 0.84, s * 0.54, s * 0.74)
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      grove.add(
        'leaf',
        pick(leafColors),
        x + 0.54 * s * cos(a),
        y + (0.35 + 0.1 * rng()) * s,
        z + 0.46 * s * sin(a),
        s * 0.39,
        s * 0.38,
        s * 0.44,
        0.65,
        Math.PI * 0.5 - a,
      )
    }
    for (let i = 0; i < 4; i++) {
      const a = (tau * i) / 4 + 0.2
      grove.add(
        'leaf',
        pick(leafColors.slice(2)),
        x + 0.27 * s * cos(a),
        y + 0.71 * s,
        z + 0.25 * s * sin(a),
        s * 0.33,
        s * 0.29,
        s * 0.42,
        0.3,
        Math.PI * 0.5 - a,
      )
    }
    shades.push([x, z, 1.32 * s, 1.14 * s, 0.61])
    if (fruit) {
      strawberry(grove, x - 0.37 * s, y + 0.57 * s, z + 0.77 * s, s * 0.24)
      strawberry(grove, x + 0.45 * s, y + 0.62 * s, z + 0.7 * s, s * 0.23)
      flower(grove, x + 0.11 * s, y + 0.95 * s, z + 0.33 * s, 0.24 * s, '#fffdee', '#ffb627')
    }
  }
  function tree(x: number, z: number, s: number, kind: number, far = false) {
    const bits = far ? border : kind === 2 ? new Shapes() : grove
    if (kind === 2) fruitTrees.push(bits)
    const trunk = '#a76536'
    shades.push([x, z, s * 1.91, s * 1.63, 0.43], [x, z, 0.81 * s, 0.74 * s, 0.65])
    bits.add('stem', trunk, x, s * 1.08, z, s * 0.347, 2.24 * s, s * 0.347)
    for (let i = 0; i < 4 && !far; i++) {
      const a = i * 1.57 + 0.66
      bits.beam(trunk, x + 0.49 * s * sin(a), 0.034, z + 0.49 * s * cos(a), x, 0.62 * s, z, 0.165 * s)
    }
    if (kind === 3) {
      for (let j = 0; j < 3; j++) {
        const r = (1.48 - j * 0.3) * s
        const paint = ['#408967', '#67aa51', '#91c948'][j]
        bits.add('pine', paint, x, (2.16 + j * 0.92) * s, z, r, 1.9 * s, r)
        for (let i = 0; i < 8; i++) {
          const a = (tau * i) / 8
          bits.add(
            'leaf',
            paint,
            x + sin(a) * r * 0.53,
            (1.55 + j * 0.92) * s,
            z + cos(a) * r * 0.53,
            r * 0.45,
            0.9 * s,
            r * 0.51,
            0.64,
            a,
          )
        }
      }
      bits.add('leaf', '#b1d851', x, 4.02 * s, z, 0.55 * s, 0.62 * s, 0.55 * s)
      return
    }
    const colors = kind === 1 ? pinks : leafColors
    for (const sign of [-1, 1]) bits.beam(trunk, x, 1.05 * s, z, x + 0.99 * s * sign, 2.17 * s, z, 0.22 * s)
    bits.add('leaf', colors[0], x, 2.41 * s, z, 1.78 * s, 1.16 * s, 1.62 * s)
    for (let ring = 0; ring < 3; ring++) {
      const n = (far ? [7, 5, 3] : [11, 9, 5])[ring]
      const r = [1.34, 1.04, 0.51][ring] * s
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n + ring * 0.36
        const h = (2.06 + ring * 0.605 + rng() * 0.28) * s
        const l = (0.63 + 0.2 * rng()) * s
        const paint = colors[Math.min(4, ring + Math.floor(rng() * 3))]
        bits.add(
          far ? 'petal' : 'leaf',
          paint,
          x + r * sin(a),
          h,
          z + r * cos(a),
          l * 0.91,
          l * 0.94,
          l * 1.11,
          0.54,
          a,
        )
      }
    }
    if (kind === 1) {
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4,
          t = 1.14 + sin(i) * 0.33
        flower(
          bits,
          x + cos(a) * t * s,
          (3.29 + 0.69 * sin(a)) * s,
          z + (1.73 - 0.72 * sin(a) - 0.18 * Math.abs(cos(a))) * s,
          (0.28 + rng() * 0.14) * s,
          '#ffede8',
          '#ffac78',
          1.08,
        )
      }
    }
    if (kind === 2) {
      for (let i = 0; i < 5; i++) {
        if (i === 2) continue // The front apple moves independently when it falls.
        const a = [-0.52, 0.53, 0.04, -1.13, 1.28][i]
        const fx = x + 1.99 * s * sin(a),
          fz = z + 1.99 * s * cos(a),
          fy = (2.42 + 0.48 * sin(4 * i)) * s
        const red = x > 0 || x === orchard[0].x
        bits.add('fruit', red ? '#f5533d' : '#ffad0d', fx, fy, fz, 0.39 * s, 0.437 * s, 0.39 * s)
        bits.add(
          'leaf',
          '#5f9932',
          fx - 0.18 * s,
          fy + 0.41 * s,
          fz,
          0.27 * s,
          0.096 * s,
          0.14 * s,
          0,
          0.3,
          0.25,
        )
        bits.beam('#754c24', fx, fy + 0.4 * s, fz, fx + 0.07 * s, fy + 0.62 * s, fz, 0.049 * s)
      }
    }
  }
  for (const [x, z, s, kind] of trees) tree(x, z, s, kind)
  for (let j = 0; j < 3; j++)
    for (let x = -26; x < 29; x += 3.64 + rng()) {
      const z = -11.55 - j * 3.04 + rng() * 1.4
      if (edge(x, z) > 1.3) tree(x, z, 1.17 + rng() * 0.62, 0, true)
    }
  for (const sign of [-1, 1])
    for (let j = 0; j < 2; j++)
      for (let z = -8.5; z < 11; z += 3.7) {
        tree(sign * (16.7 + j * 3.51 + rng()), z + rng(), 1.2 + rng() * 0.52, 0, true)
      }
  for (const base of pedestals) {
    const size = lanternBases.includes(base) ? 0.31 : 0.71
    grove.add('post', '#b99568', base.x, 0.014, base.z, size, 0.138, size)
    grove.add('post', '#f0cc8f', base.x, 0.094, base.z, size * 0.99, 0.05, size * 0.99)
    shades.push([base.x, base.z, size * 1.4, size * 1.36, 0.46])
  }
  for (const [x, z, size] of stones) {
    grove.add('stone', '#b7a483', x, 0.18 * size, z, size, size * 0.8, size, 0.11, rng() * 6, 0.16)
    shades.push([x, z, 1.58 * size, size * 1.41, 0.6])
  }

  const shrubs = [
    [-5.3, 11.47, 0.77, 1],
    [-7.44, 14.58, 0.81, 1],
    [-8.85, 13.15, 0.89],
    [-4.4, 11.27, 0.87],
    [-10.03, 14.78, 1.1],
    [-8.48, -1.56, 0.97, 1],
    [-6.84, -1.3, 0.72],
    [-7.14, -3.54, 0.74],
    [-3.2, -1.1, 0.48],
    [-10.1, 2.53, 0.62, 1],
    [-7.99, 1.89, 0.51],
    [-7.07, 1.92, 0.4],
    [-7.97, 5.07, 0.72, 1],
    [-5.94, 5.21, 0.5],
    [-3.56, 9.37, 0.7],
    [-10.37, 8.41, 1.06],
    [-12.2, -1.55, 0.96, 1],
    [-1.44, -5.36, 0.6],
    [4.3, -4.65, 0.43],
    [9.82, -4.74, 0.83, 1],
    [10.79, -3.91, 0.68],
    [11.48, 2.81, 0.87, 1],
    [9.58, 3.59, 0.65],
    [6.12, 7.79, 0.43],
    [4.43, 9.36, 0.55],
    [12.8, -2.77, 0.88],
    [12.88, -7.55, 1.08],
    [-4.86, 7.26, 0.56],
    [-5.43, 7.1, 0.3],
    [-11.4, -5.6, 0.86],
    [-8.29, 9.21, 0.67, 1],
  ]
  for (const [x, z, s, berries] of shrubs) bush(x, 0, z, s, !!berries)
  for (let i = 0; i < 36; i++) {
    const x = (rng() - 0.5) * 31,
      z = -9.05 - rng() * 2.09
    if (edge(x, z) > 0.85) bush(x, 0, z, 0.51 + rng() * 0.72)
  }
  for (const row of fence) {
    row.forEach(({ x, z }, i) => {
      const paint = i % 2 ? '#edb56a' : '#efbc76'
      grove.add('post', paint, x, 0.46, z, 0.136, 0.92, 0.136)
      grove.add('post', '#ffe0a0', x, 0.934, z, 0.14, 0.032, 0.14)
      grove.add('post', '#d5914f', x, 0.938, z, 0.079, 0.032, 0.079)
      shades.push([x, z, 0.39, 0.39, 0.52])
      if (!i) return
      const a = row[i - 1]
      const r = Math.atan2(x - a.x, z - a.z)
      for (const y of [0.31, 0.708])
        grove.add(
          'timber',
          '#ebb069',
          (x + a.x) * 0.5,
          y,
          (z + a.z) * 0.5,
          0.119,
          0.162,
          distance(a, row[i]),
          0,
          r,
        )
    })
  }
  function clump(x: number, z: number, s: number, bloom: boolean) {
    const color = pick(['#56983d', '#82b446', '#70a342', '#7cb434'])
    const a = rng() * tau
    for (let j = 0; j < 4; j++) {
      const q = a + j * 1.57
      floor.add(
        'petal',
        color,
        x + sin(q) * 0.136 * s,
        0.088 * s,
        z + cos(q) * 0.136 * s,
        s * 0.113,
        s * 0.071,
        s * 0.18,
        -0.44,
        q,
      )
    }
    shades.push([x, z, 0.44 * s, 0.37 * s, 0.35])
    if (bloom) {
      const r = (0.135 + 0.085 * rng()) * s
      flower(floor, x, 0.269 * s, z, r, pick(daisies), '#ffb01a')
    }
  }
  for (const [x, z] of [
    [-6.56, 12.48],
    [-8.63, 13.46],
    [-4.39, 12.25],
    [-4.55, 10.13],
    [-6.72, -0.91],
    [-5.9, -1.69],
    [-2.84, -1.18],
    [-2.04, -2.06],
    [-7.85, 0.04],
    [-8, 3.3],
    [-3.58, 3.85],
    [0.63, 4.76],
    [4.26, 6.32],
    [3.36, 8.34],
    [5.03, -3.73],
    [8.3, -2.24],
    [10.27, -1.71],
    [-4.65, 6.51],
    [-7.14, 7.26],
    [-7.68, 9.62],
    [-10.51, 2.72],
  ]) {
    for (let i = 0; i < 5; i++) {
      const at = point(x + 0.51 * cos(2.43 * i), z + 0.39 * sin(2.43 * i))
      if (!pedestals.some((q) => distance(q, at) < 0.67)) clump(at.x, at.z, 0.93 + rng() * 0.72, true)
    }
  }
  for (let i = 0; i < 1500; i++) {
    const x = rng() * 33 - 16.5,
      z = rng() * 20 - 10.4,
      p = point(x, z)
    if (
      edge(x, z) < 0.46 ||
      trailDistance(p) < 1.06 ||
      distance(p, inn) < 3 ||
      distance(p, bakery) < 2.34 ||
      distance(p, bridge) < 2.21
    )
      continue
    if (pedestals.some((q) => distance(q, p) < 0.67)) continue
    if (x > 0.2 && x < 3.87 && z > 5.05 && z < 7.65) continue
    if (rng() < 0.42) clump(x, z, 0.42 + rng() * 0.69, rng() > 0.59)
    else
      for (let j = -1; j < 2; j++) {
        floor.add(
          'bud',
          j === 0 ? '#e1e86a' : '#88b83c',
          x + j * 0.047,
          0.057,
          z,
          0.023,
          rng() * 0.096 + 0.05,
          0.038,
          0.07,
          0,
          -j * 0.54,
        )
      }
  }
  for (const [x, z] of [
    [-8.75, 8.94],
    [-12.53, 1.47],
    [11.76, 3.45],
    [-1.97, -4.99],
  ]) {
    mushroom(grove, x, 0, z, 0.61)
    mushroom(grove, x + 0.44, 0, z + 0.22, 0.37)
  }
  return { trees: [grove.build(), floor.build(false), border.build(false)], fruitTrees: fruitTrees.map(b => b.build()) }
}
