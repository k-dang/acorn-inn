import * as T from 'three'
import { flower, strawberry, mushroom } from './garden'
import { fireplace, lantern, lightFixtures as light } from './interior'
import { point, randomSequence } from './layout'
import { makeResident } from '../characters/residents'
import { Shapes } from './shapes'
import { makeGallery } from './gallery'
import { makeGuestRoom } from './guest-room'

const { sin, cos, PI } = Math
const tau = 2 * PI,
  side = [-1, 1]
const oak = '#b96c3e',
  honey = '#e49d60',
  walnut = '#773c27',
  ink = '#422031'
const milk = '#fff1d2',
  brass = '#ffc95b',
  rose = '#eb5046',
  spruce = '#267673',
  sky = '#424f9c'
const paint = [spruce, rose, '#f39843', '#7ba099', '#935773', '#3c5772']

function pot(s: Shapes, x: number, y: number, z: number, r: number, tint = spruce) {
  s.add('stem', tint, x, y + 0.56 * r, z, r, 1.12 * r, r, PI)
  s.add('post', tint, x, y + 1.09 * r, z, r * 1.09, r * 0.26, r * 1.09)
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7
    s.add(
      'leaf',
      i % 2 ? '#58934b' : '#96bd57',
      x + 0.61 * r * sin(a),
      y + 1.46 * r,
      z + 0.61 * r * cos(a),
      r * 0.4,
      r * 0.29,
      r * 0.72,
      -0.57,
      a,
    )
  }
  for (let i = -1; i < 2; i++)
    flower(s, x + i * r * 0.57, y + (i ? 1.94 : 2.34) * r, z, r * 0.56, i ? milk : '#ff8b88', brass, 0.95)
}

function bookcase(s: Shapes) {
  const x = -3.8
  s.add('timber', walnut, x, 1.3, -3.51, 2.06, 2.6, 0.28)
  for (const d of side) s.add('timber', oak, x + d * 0.99, 1.3, -3.24, 0.13, 2.6, 0.71)
  for (let j = 0; j < 5; j++) {
    const y = 0.18 + 0.6 * j
    s.add('timber', honey, x, y, -3.21, 2.22, 0.105, 0.77)
    if (j === 4) break
    for (let i = 0; i < 8; i++) {
      const xx = x - 0.81 + i * 0.148,
        h = 0.37 + 0.11 * sin(j * 7 + i * 4)
      s.add('timber', paint[(i + 3 * j) % 6], xx, y + 0.05 + h * 0.5, -3.065, 0.142, h, 0.368)
      s.add('box', brass, xx, y + 0.14, -2.88, 0.118, 0.027, 0.014)
    }
    if (j % 2 === 0) {
      s.add('timber', spruce, x + 0.59, y + 0.24, -3.07, 0.58, 0.384, 0.43)
      s.add('timber', brass, x + 0.59, y + 0.24, -2.84, 0.19, 0.079, 0.04)
    } else pot(s, x + 0.57, y + 0.05, -3.08, 0.197, '#cb6947')
  }
  pot(s, x + 0.58, 2.63, -3.15, 0.27)
  for (let i = 0; i < 3; i++)
    s.add('timber', paint[i], x - 0.52, 2.69 + 0.12 * i, -3.19, 0.71, 0.118, 0.469, 0, 0.16 * i)
}

function table(s: Shapes, x: number, z: number, w: number, h: number, d: number) {
  for (const a of side)
    for (const b of side) {
      const at = x + a * w * 0.407,
        depth = z + b * d * 0.34
      s.add('post', walnut, at, h * 0.45, depth, 0.09, h * 0.9, 0.09)
      s.add('leaf', oak, at, 0.113, depth, 0.117, 0.09, 0.117)
    }
  s.add('timber', walnut, x, h - 0.17, z, w * 0.92, 0.18, d * 0.93)
  s.add('timber', honey, x, h - 0.074, z, w, 0.148, d)
}

function book(s: Shapes, x: number, y: number, z: number) {
  for (const d of side) {
    s.add('timber', spruce, x + d * 0.286, y + 0.062, z, 0.581, 0.064, 0.76, 0, 0, -d * 0.099)
    s.add('timber', milk, x + d * 0.27, y + 0.127, z, 0.541, 0.12, 0.69, 0, 0, -d * 0.099)
    for (let i = 0; i < 4; i++)
      s.add(
        'box',
        '#cc9c6d',
        x + d * (i === 3 ? 0.19 : 0.271),
        y + 0.19,
        z - 0.193 + i * 0.113,
        i === 3 ? 0.227 : 0.38,
        0.01,
        0.023,
        0,
        0,
        -d * 0.099,
      )
  }
  s.add('timber', rose, x, y + 0.205, z + 0.24, 0.062, 0.017, 0.433)
}

function mug(s: Shapes, x: number, y: number, z: number, r: number, color: string) {
  s.add('post', color, x, y + 0.87 * r, z, r, 1.74 * r, r)
  s.add('ring', color, x + r, y + 0.94 * r, z, 0.67 * r, 0.69 * r, r)
  s.add('post', walnut, x, y + 1.72 * r, z, 0.84 * r, 0.071 * r, 0.84 * r)
  for (let i = 0; i < 3; i++)
    s.add(
      'leaf',
      milk,
      x + cos(i * 2.1) * r * 0.41,
      y + 1.81 * r,
      z + sin(i * 2.1) * r * 0.39,
      0.24 * r,
      0.18 * r,
      0.25 * r,
    )
  flower(s, x, y + 0.94 * r, z + r, r * 0.52, milk, brass, PI / 2)
}

function porthole(
  s: Shapes,
  lit: Shapes,
  x: number,
  r: number,
  view: 'moon' | 'stars' | 'sun' | 'cloud' = 'moon',
) {
  const night = view === 'moon' || view === 'stars'
  const y = 2.27,
    color = night ? sky : '#93d4e8'
  for (const [size, depth, c] of [
    [1.154, -3.61, walnut],
    [1.08, -3.55, honey],
    [1.01, -3.49, brass],
  ] as const)
    s.add('post', c, x, y, depth, r * size, 0.097, r * size, PI / 2)
  lit.add('post', color, x, y, -3.43, r, 0.06, r, PI / 2)
  if (night) {
    if (view === 'moon') {
      lit.add('fruit', '#fff5bd', x - 0.39 * r, y + 0.397 * r, -3.36, r * 0.236, 0.236 * r, 0.026)
      lit.add('fruit', color, x - 0.29 * r, y + 0.474 * r, -3.33, r * 0.207, 0.207 * r, 0.024)
    }
    for (let i = 0; i < 21; i++) {
      const a = 2.4 * i + (view === 'stars' ? x : 0),
        b = 0.178 + i * 0.034
      if (view === 'moon' && sin(a) < 0 && cos(a) > 0) continue
      lit.add('petal', milk, x + r * b * sin(a), y + r * b * cos(a), -3.35, 0.022, 0.022, 0.02)
    }
    for (let i = -4; i <= 4; i++) {
      const h = 0.28 + 0.077 * sin(i * 3.7)
      lit.add(
        'pine',
        '#276583',
        x + i * r * 0.159,
        y + r * (0.106 + h / 2 - Math.sqrt(1 - (i * 0.159) ** 2)),
        -3.38,
        0.105 * r,
        h * r,
        0.033,
      )
    }
  } else {
    if (view === 'sun')
      lit.add('fruit', '#ffe7a4', x + 0.325 * r, y + 0.39 * r, -3.36, r * 0.192, r * 0.192, 0.021)
    for (const i of [-1, 0, 1])
      lit.add(
        'leaf',
        '#fff7e7',
        x - r * ((view === 'sun' ? 0.411 : -0.287) + i * 0.153),
        y + r * (0.35 - 0.056 * Math.abs(i)),
        -3.36,
        0.142 * r,
        0.105 * r,
        0.019,
      )
  }
  s.add('timber', oak, x, y, -3.265, 0.067, 2.11 * r, 0.097)
  s.add('timber', oak, x, y - 0.06, -3.265, 2.11 * r, 0.067, 0.097)
  s.add('timber', honey, x, y - r * 1.082, -3.34, r * 2.47, 0.121, 0.48)
  if (!night || r < 0.94) return
  s.add('timber', walnut, x, y + r * 1.111, -3.12, r * 2.9, 0.081, 0.085)
  for (const d of side) {
    s.add('leaf', brass, x + d * r * 1.469, y + r * 1.111, -3.12, 0.114, 0.097, 0.097)
    for (let i = 0; i < 3; i++) {
      const xx = x + d * (r * 1.074 + i * 0.137)
      s.add(
        'timber',
        i % 2 ? '#31736f' : '#438985',
        xx,
        y + 0.521 * r,
        -3.163 + i * 0.015,
        0.156,
        r * 1.112,
        0.242,
        0,
        0,
        -d * 0.105,
      )
      s.add('timber', spruce, xx, y - 0.539 * r, -3.156 + i * 0.015, 0.156, r * 1.089, 0.242, 0, 0, d * 0.105)
    }
    s.add('leaf', brass, x + d * (r * 1.075 + 0.079), y, -3.093, 0.287, 0.067, 0.153)
    s.add('leaf', honey, x + d * (r * 1.075 + 0.079), y - 0.087, -2.936, 0.063, 0.087, 0.063)
  }
}

function attic(s: Shapes, lit: Shapes) {
  bookcase(s)
  const bed = 3.41
  s.add('timber', walnut, bed, 0.35, -2.13, 2.57, 0.333, 2.76)
  s.add('timber', milk, bed, 0.62, -2.13, 2.41, 0.365, 2.72)
  s.add('timber', oak, bed, 0.91, -3.48, 2.46, 1.49, 0.212)
  s.add('timber', spruce, bed, 0.768, -1.69, 2.488, 0.351, 1.96)
  s.add('timber', '#98cfa8', bed, 0.937, -2.46, 2.487, 0.149, 0.27)
  for (const d of side) {
    s.add('fruit', milk, bed + 0.54 * d, 0.959, -2.98, 0.556, 0.24, 0.409, 0.24, d * 0.124)
    for (const z of [-0.75, -3.43]) {
      const y = z < -2 ? 1.78 : 1
      s.add('post', oak, bed + d * 1.22, y / 2, z, 0.096, y, 0.096)
      s.add('fruit', honey, bed + d * 1.22, y, z, 0.143, 0.143, 0.143)
      s.add('post', brass, bed + d * 1.22, y - 0.144, z, 0.115, 0.051, 0.115)
    }
  }
  for (let i = -3; i <= 3; i++) s.add('timber', oak, bed + 0.304 * i, 0.53, -0.664, 0.269, 0.43, 0.146)
  for (const h of [0.269, 0.788]) s.add('timber', walnut, bed, h, -0.638, 2.32, 0.121, 0.172)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4; i++) {
      const x = bed - 0.855 + i * 0.531 + 0.116 * (j % 2),
        z = -1.06 - j * 0.492
      s.add('timber', i % 2 === j % 2 ? brass : milk, x, 0.952, z, 0.126, 0.014, 0.126, 0, 0.783)
    }
  flower(s, bed, 0.536, -0.572, 0.2, brass, walnut, PI / 2)
  for (let i = -1; i <= 1; i++) {
    const x = bed + 0.933 * i,
      y = 2.448 + 0.372 * Math.abs(i)
    s.add('stem', walnut, x, (3.623 + y) / 2, -3.46, 0.014, 3.623 - y, 0.014)
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5
      lit.add('leaf', '#ffdf6c', x + 0.073 * sin(a), y + 0.073 * cos(a), -3.46, 0.064, 0.109, 0.041, 0, 0, -a)
    }
  }
  // Suitcase, writing desk and empty brass lamp seat.
  s.add('timber', '#b85936', -3.58, 0.438, -1.484, 1.524, 0.883, 0.721)
  for (const x of [-4.03, -3.13]) {
    s.add('timber', walnut, x, 0.44, -1.483, 0.124, 0.898, 0.744)
    s.add('timber', brass, x, 0.496, -1.103, 0.177, 0.163, 0.068)
  }
  s.add('ring', walnut, -3.58, 0.91, -1.51, 0.261, 0.154, 0.38)
  s.add('timber', milk, -3.58, 0.404, -1.098, 0.356, 0.254, 0.045, 0, 0, -0.122)
  s.add('pine', spruce, -3.58, 0.417, -1.071, 0.116, 0.215, 0.019)
  pot(s, -2.67, 0, -2.06, 0.375, '#cc6d3f')
  table(s, -0.8, -1.65, 2.72, 1.048, 1.46)
  for (const x of [-1.36, -0.24]) {
    s.add('timber', oak, x, 0.772, -1.028, 1.049, 0.26, 0.124)
    s.add('leaf', brass, x, 0.771, -0.952, 0.059, 0.06, 0.055)
  }
  s.add('post', walnut, -1.57, 1.094, -1.55, 0.366, 0.097, 0.366)
  s.add('ring', brass, -1.57, 1.148, -1.55, 0.35, 0.35, 0.165, PI / 2)
  book(s, -0.55, 1.048, -1.41)
  for (let i = 0; i < 5; i++) s.add('timber', paint[i], -0.76 + 0.135 * i, 1.267, -2.094, 0.12, 0.45, 0.344)
  pot(s, 0.244, 1.048, -2.069, 0.17)
  s.add('post', ink, -1.147, 1.174, -2.087, 0.114, 0.244, 0.114)
  s.beam('#f3963c', -1.146, 1.247, -2.094, -0.953, 1.834, -2.114, 0.023)
  s.add('leaf', '#ffa64a', -0.989, 1.726, -2.114, 0.082, 0.22, 0.038, 0, 0, -0.35)
}

function deskLamp(berry: boolean) {
  const shell = new Shapes(),
    bulb = new Shapes()
  shell.add('post', brass, 0, 0.1, 0, 0.137, 0.2, 0.137)
  bulb.add('fruit', berry ? '#ff8077' : '#fff3a4', 0, 0.456, 0, 0.34, 0.366, 0.34)
  if (berry) {
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6
      shell.add('leaf', '#80ab46', sin(a) * 0.17, 0.802, cos(a) * 0.17, 0.102, 0.052, 0.203, 0.277, a)
      for (const h of [0.372, 0.562])
        bulb.add('petal', '#fff2b7', sin(a + h * 2) * 0.327, h, cos(a + h * 2) * 0.327, 0.027, 0.041, 0.029)
    }
  } else {
    shell.add('fruit', oak, 0, 0.716, 0, 0.372, 0.193, 0.372)
    shell.add('post', walnut, 0, 0.681, 0, 0.391, 0.086, 0.391)
    shell.add('post', brass, 0, 0.631, 0, 0.398, 0.042, 0.398)
    shell.add('leaf', '#8fba4e', -0.125, 0.91, 0, 0.163, 0.049, 0.079, 0, 0, -0.25)
  }
  shell.add('stem', walnut, 0, 0.9, 0, 0.049, 0.22, 0.049, 0, 0, -0.24)
  const root = shell.build()
  root.add(light(bulb))
  root.position.set(-1.57, 1.14, -1.55)
  return root
}

function oven(s: Shapes, lit: Shapes, x: number) {
  s.add('timber', '#ce7148', x, 1.058, -2.743, 2.172, 2.116, 1.35)
  s.add('timber', '#e5a16e', x, 3.381, -2.975, 1.67, 2.59, 1.051)
  for (let j = 0; j < 6; j++)
    s.add(
      'timber',
      j % 2 ? '#da865a' : '#c97649',
      x + 0.477 * sin(j * 4),
      2.695 + j * 0.315,
      -2.454,
      0.472,
      0.183,
      0.064,
    )
  s.add('timber', walnut, x, 0.126, -2.368, 2.425, 0.25, 1.834)
  s.add('timber', ink, x, 0.553, -2.032, 1.58, 0.935, 0.123)
  s.add('post', ink, x, 0.904, -2.031, 0.786, 0.128, 0.786, PI / 2)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.312
    s.add(
      'timber',
      i % 2 ? '#efac76' : '#d88a5c',
      x + 0.87 * sin(a),
      0.895 + 0.865 * cos(a),
      -1.922,
      0.254,
      0.303,
      0.23,
      0,
      0,
      -a,
    )
  }
  for (const d of side) {
    for (let i = 0; i < 2; i++)
      s.add('timber', honey, x + d * 0.87, 0.398 + i * 0.254, -1.922, 0.28, 0.244, 0.24)
    s.add('post', walnut, x, 0.345, -1.61, 0.121, 1.15, 0.12, 0, 0, PI / 2 + d * 0.18)
  }
  s.add('timber', walnut, x, 2.023, -2.74, 2.488, 0.195, 1.588)
  pot(s, x - 0.754, 2.119, -2.288, 0.224)
  lantern(s, lit, x + 0.794, 2.119, -2.362, 0.163)
  s.add('timber', spruce, x + 0.05, 2.407, -2.252, 0.687, 0.576, 0.11)
  flower(s, x + 0.05, 2.412, -2.18, 0.223, milk, brass, PI / 2)
  const flame = fireplace(x)
  flame.fire.position.z = 0.169
  return flame
}

function cake(s: Shapes, x: number, y: number, z: number) {
  s.add('post', milk, x, y + 0.031, z, 0.471, 0.062, 0.471)
  for (let j = 0; j < 4; j++)
    s.add('post', j % 2 ? milk : '#ed9c4b', x, y + 0.114 + j * 0.09, z, 0.372, 0.097, 0.372)
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    strawberry(s, x + sin(a) * 0.273, y + 0.526, z + cos(a) * 0.273, 0.078)
  }
}

function pastryStall(s: Shapes) {
  for (const h of [1.65, 2.245]) {
    s.add('timber', oak, 0, h, -3.29, 3.68, 0.098, 0.628)
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.387
      s.add('post', i % 2 ? '#cd3f4a' : '#d57130', x, h + 0.234, -3.212, 0.156, 0.361, 0.156)
      s.add('post', milk, x, h + 0.431, -3.212, 0.169, 0.092, 0.169)
      s.add('timber', milk, x, h + 0.225, -3.061, 0.176, 0.12, 0.021)
    }
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.352,
      color = i % 2 ? '#ed6054' : milk
    s.add('timber', color, x, 3.068, -3.042, 0.361, 0.151, 1.097, 0.277)
    s.add('leaf', color, x, 2.868, -2.514, 0.183, 0.179, 0.102)
  }
  table(s, -0.512, -1.468, 3.294, 1.045, 1.205)
  for (let i = -4; i <= 4; i++)
    s.add('timber', i % 2 ? oak : '#c87d44', -0.513 + 0.333 * i, 0.472, -0.935, 0.336, 0.924, 0.179)
  s.add('fruit', walnut, -0.512, 0.481, -0.803, 0.231, 0.263, 0.138)
  s.add('leaf', honey, -0.512, 0.597, -0.747, 0.273, 0.126, 0.167)
  s.add('leaf', '#84b441', -0.458, 0.746, -0.762, 0.153, 0.056, 0.109, 0, 0, 0.351)
  cake(s, -1.453, 1.045, -1.456)
  s.add('timber', '#ffe0a0', 0.01, 1.075, -1.458, 1.69, 0.06, 0.966)
  for (let i = -1; i <= 1; i++)
    for (const z of [-1.679, -1.225]) {
      const x = 0.53 * i
      s.add('fruit', '#d8782d', x, 1.241, z, 0.268, 0.188, 0.193)
      for (let j = -1; j <= 1; j++)
        s.add('petal', '#ffe4a3', x + 0.12 * j, 1.423 - 0.026 * Math.abs(j), z, 0.023, 0.015, 0.104, 0, -0.45)
    }
  table(s, 3.679, -1.796, 1.983, 0.825, 1.067)
  cake(s, 3.354, 0.826, -1.78)
  pot(s, 4.284, 0.825, -1.829, 0.247)
}

function springBaths(s: Shapes) {
  const rng = randomSequence(173)
  for (const x of [-3.62, 0, 3.62]) {
    const r = x ? 1.196 : 1.845,
      z = -2.117
    s.add('post', walnut, x, 0.56, z, r, 1.12, 1.08)
    for (let i = 0; i < 28; i++) {
      const a = (tau * i) / 28
      s.add(
        'timber',
        i % 2 ? oak : '#c77944',
        x + r * sin(a),
        0.584,
        z + cos(a) * 1.046,
        0.245 * r,
        1.133,
        0.124,
        0,
        Math.atan2(sin(a), r * cos(a)),
      )
    }
    for (const h of [0.188, 0.873]) s.add('post', '#b17926', x, h, z, r * 1.071, 0.091, 1.161)
    s.add('post', '#ffe09a', x, 1.139, z, r * 1.065, 0.117, 1.151)
    s.add('post', '#4dbac5', x, 1.193, z, r * 0.933, 0.052, 0.974)
    for (let i = 0; i < 26; i++) {
      const a = rng() * tau,
        d = 0.605 + rng() * 0.216,
        b = 0.034 + 0.067 * rng()
      s.add('leaf', '#bdeeee', x + r * d * sin(a), 1.216, z + d * cos(a), b, b, b)
    }
    s.add('leaf', '#95c155', x - 0.419 * r, 1.239, z + 0.044, 0.22, 0.034, 0.187)
    flower(s, x - 0.423 * r, 1.289, z, 0.127, '#ffc2d5', brass)
  }
  for (const d of side) pot(s, d * 2.449, 0, -1.096, 0.438)
  const pearl = new Shapes()
  pearl.add('fruit', '#ffddef', 0, 0, 0, 0.394, 0.394, 0.394)
  pearl.add('leaf', '#fff6fc', -0.144, 0.268, 0.246, 0.082, 0.074, 0.057)
  pearl.add('leaf', '#fff6fc', -0.008, 0.305, 0.254, 0.031, 0.035, 0.036)
  const group = pearl.build()
  group.position.set(0, 1.53, -1.773)
  return group
}

function readingNook(s: Shapes, lit: Shapes) {
  bookcase(s)
  const rng = randomSequence(43)
  table(s, 0, -1.426, 2.661, 0.942, 1.12)
  book(s, 0, 0.942, -1.392)
  for (const x of [-1.781, 1.855, 3.746]) {
    const size = x > 3 ? 2.544 : 2.157
    mushroom(s, x, 0, -2.486, size)
    for (let j = 0; j < 6; j++)
      mushroom(s, x - 0.631 + 0.237 * j, 0, -0.994 - 0.441 * rng(), 0.289 + 0.511 * rng())
  }
  for (const d of side) {
    s.add('post', '#61c4b9', d * 0.938, 1.237, -1.496, 0.212, 0.599, 0.212)
    s.add('post', walnut, d * 0.938, 1.587, -1.496, 0.141, 0.144, 0.141)
    s.add('leaf', milk, d * 0.938 - 0.091, 1.381, -1.298, 0.025, 0.077, 0.019)
  }
  for (let j = 0; j < 43; j++) {
    const r = 0.02 + 0.03 * rng()
    lit.add('petal', '#ffed8a', rng() * 6.8 - 2.5, 0.441 + rng() * 2.755, -1.154 - rng() * 1.36, r, r, r)
  }
  const star = new Shapes()
  star.add('fruit', '#ffe367', 0, 0, 0, 0.349, 0.353, 0.173)
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    star.add('leaf', '#ffe367', sin(a) * 0.296, cos(a) * 0.296, 0, 0.161, 0.273, 0.103, 0, 0, -a)
  }
  for (const d of side) {
    star.add('leaf', ink, d * 0.127, 0.059, 0.162, 0.03, 0.038, 0.015)
    star.add('leaf', '#ff987d', d * 0.193, -0.021, 0.145, 0.054, 0.029, 0.012)
  }
  const group = light(star)
  group.position.set(0, 1.738, -1.679)
  group.rotation.x = -0.366
  return group
}

function orchard(s: Shapes) {
  const rng = randomSequence(42),
    pink = ['#f2768e', '#ffabb0', '#f98797', '#ffd5be']
  const drifting = new Shapes()
  for (const d of side) {
    const x = d * 3.265
    s.add('stem', walnut, x, 1.107, -2.297, 0.209, 2.214, 0.209)
    for (const sign of side) s.beam(oak, x, 0.841, -2.297, x + 0.699 * sign, 1.762, -2.297, 0.135)
    for (let j = 0; j < 3; j++) {
      const r = 1.005 - j * 0.273
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10 + 0.521 * j
        const px = x + sin(a) * r,
          y = 1.56 + j * 0.532 + 0.312 * rng(),
          z = -2.284 + cos(a) * r * 0.792
        s.add('fruit', pink[Math.floor(4 * rng())], px, y, z, 0.514, 0.459, 0.452)
        if (cos(a) > 0.21) flower(s, px, y + 0.218, z + 0.39, 0.172, milk, brass, 0.925)
      }
    }
    for (let i = 0; i < 27; i++) {
      const px = x + (rng() - 0.5) * 2.877
      s.add('petal', pink[i % 4], px, 0.007, -0.563 - rng() * 2.061, 0.061, 0.018, 0.04, 0, rng() * PI)
      if (i % 3 === 0)
        drifting.add(
          'petal',
          pink[i % 4],
          px,
          rng() * 2 + 0.434,
          -0.684 - rng() * 0.633,
          0.068,
          0.019,
          0.051,
          rng(),
          0,
          rng(),
        )
    }
    s.add('post', rose, 1.813 * d, 0.207, -1.186, 0.52, 0.332, 0.52)
    s.add('post', brass, 1.813 * d, 0.255, -1.186, 0.543, 0.063, 0.543)
    s.add('fruit', '#ff8a8e', 1.813 * d, 0.369, -1.186, 0.536, 0.151, 0.536)
  }
  table(s, 0, -1.726, 2.376, 0.795, 1.187)
  for (const d of side) {
    s.add('post', milk, d * 0.709, 0.832, -1.526, 0.329, 0.071, 0.329)
    mug(s, d * 0.709, 0.859, -1.526, 0.183, d === 1 ? rose : spruce)
  }
  s.add('fruit', milk, 0, 1.061, -1.902, 0.299, 0.267, 0.274)
  s.add('ring', rose, 0.292, 1.102, -1.889, 0.186, 0.199, 0.281)
  s.beam(milk, -0.156, 1.03, -1.901, -0.432, 1.299, -1.901, 0.112)
  s.add('leaf', rose, 0, 1.292, -1.902, 0.223, 0.065, 0.219)
  s.add('leaf', brass, 0, 1.376, -1.902, 0.061, 0.055, 0.061)
  flower(s, 0, 1.1, -1.638, 0.109, rose, brass, 1.408)
  return drifting.build(false)
}

function winter(s: Shapes) {
  const rng = randomSequence(21)
  for (const d of side) {
    const x = d * 3.625
    s.add('post', walnut, x, 0.967, -2.239, 0.222, 1.934, 0.222)
    for (let j = 0; j < 3; j++) {
      const y = 1.054 + 0.667 * j,
        r = 1.193 - 0.234 * j
      s.add('pine', spruce, x, y, -2.239, r, 1.452, r)
      s.add('pine', '#e3f3ff', x, y + 0.191, -2.239, r * 0.985, 1.449, r * 0.985)
    }
    for (let i = 0; i < 12; i++)
      s.add('leaf', '#e9f3ff', x + (rng() - 0.5) * 1.893, 0.118, -1.013 - rng() * 1.826, 0.375, 0.266, 0.393)
  }
  const x = 1.966,
    z = -1.303
  s.add('fruit', '#eef9ff', x, 0.61, z, 0.61, 0.61, 0.61)
  s.add('fruit', '#eef9ff', x, 1.468, z, 0.449, 0.456, 0.449)
  s.add('post', rose, x, 1.103, z, 0.404, 0.156, 0.404)
  s.add('timber', rose, x + 0.251, 0.952, z + 0.395, 0.144, 0.417, 0.101, -0.45, 0, 0.323)
  for (const d of side) s.add('leaf', ink, x + d * 0.142, 1.598, z + 0.41, 0.053, 0.056, 0.044)
  s.add('pine', '#fc7724', x - 0.056, 1.508, z + 0.569, 0.093, 0.339, 0.093, 1.45, -0.315)
  for (let j = 0; j < 3; j++) s.add('leaf', ink, x, 0.496 + 0.201 * j, z + 0.591, 0.047, 0.047, 0.047)
  s.add('post', '#297c82', x, 1.87, z, 0.446, 0.096, 0.446)
  s.add('post', '#336678', x, 2.068, z, 0.286, 0.315, 0.286)
  s.add('post', brass, x, 1.959, z, 0.292, 0.091, 0.292)
  table(s, -1.997, -1.272, 1.223, 0.724, 1.03)
  mug(s, -2.038, 0.724, -1.302, 0.288, rose)
}

function observatory(s: Shapes, lit: Shapes) {
  bookcase(s)
  pot(s, 3.725, 0, -1.477, 0.546, '#9270bd')
  const objects = [
    [-2.422, 2.663, 0.23],
    [-1.662, 2.201, 0.338],
    [0.895, 2.871, 0.169],
    [2.849, 2.433, 0.323],
    [3.813, 2.941, 0.247],
  ]
  objects.forEach(([x, y, r], i) => {
    s.add('stem', brass, x, (y + 4.884) / 2, -2.182, 0.012, 4.884 - y, 0.012)
    s.add('fruit', ['#e49964', '#8da2ef', '#75bcee', '#d395de', '#de9351'][i], x, y, -2.182, r, r, r)
    s.add('ring', brass, x, y, -2.182, r * 1.578, r * 1.573, 0.132, 0.849, 0.355 * cos(i * 3), 0.43)
  })
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3
    s.beam(honey, 0.231, 1.21, -1.729, 0.231 + 0.764 * sin(a), 0, -1.729 + 0.776 * cos(a), 0.077)
  }
  const rng = randomSequence(88)
  for (let i = 0; i < 21; i++) {
    const x = rng() * 2.41 + 2.34,
      y = 0.936 + rng() * 2.61
    lit.add('leaf', '#fff9c5', x, y, -3.511, 0.078, 0.016, 0.021)
    lit.add('leaf', '#fff9c5', x, y, -3.511, 0.017, 0.104, 0.021)
  }
  const scope = new Shapes()
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.787,
      r = 0.161 + i * 0.087
    scope.add('post', i % 2 ? '#316d87' : '#224d71', x, 0, 0, r, 0.819, r, 0, 0, PI / 2)
    scope.add('post', brass, x + 0.353, 0, 0, r + 0.025, 0.106, r + 0.025, 0, 0, PI / 2)
  }
  scope.add('post', walnut, -1.236, 0, 0, 0.121, 0.205, 0.121, 0, 0, PI / 2)
  scope.add('post', brass, 0.837, 0, 0, 0.352, 0.079, 0.352, 0, 0, PI / 2)
  scope.add('leaf', brass, 0, 0, 0.246, 0.156, 0.147, 0.044)
  const group = scope.build()
  group.position.set(0.231, 1.316, -1.729)
  group.rotation.y = 0.264
  return group
}

export function residentPosition(id: string) {
  // Fig stands opposite the snowman. Leave room behind the cats for stools and planters.
  return point(id === 'snow' ? -1.9 : 1.9, id === 'bakery' || id === 'moon' ? -0.66 : -0.28)
}

export function makeSuite(id: string) {
  const s = new Shapes(),
    lit = new Shapes(),
    root = new T.Group()
  let update = (_seconds: number) => {}
  let setLamp = (_lamp: string) => {}

  const gallery = id === 'gallery' ? makeGallery() : undefined
  if (gallery) {
    root.add(gallery.root)
    porthole(s, lit, 0, 1.04, 'sun')
    update = gallery.update
  }
  const guestRoom = id === 'guest' ? makeGuestRoom() : undefined
  if (guestRoom) {
    root.add(guestRoom.root)
    porthole(s, lit, -2.96, 0.981, 'cloud')
    porthole(s, lit, 2.98, 1.03, 'sun')
    pot(s, 0.97, 0, -2.69, 0.654)
    update = guestRoom.update
  }
  if (id === 'attic') {
    attic(s, lit)
    porthole(s, lit, -0.708, 1.148)
    const gold = deskLamp(false),
      berry = deskLamp(true)
    const cup = new Shapes(),
      wings = new Shapes()
    mug(cup, 0.259, 1.048, -1.346, 0.177, spruce)
    cup.beam('#ffac34', -0.717, 1.297, -1.25, -0.332, 1.297, -1.538, 0.029)
    cup.add('petal', rose, -0.729, 1.297, -1.246, 0.041, 0.04, 0.041)
    const cocoa = cup.build()
    for (const d of side) wings.add('leaf', milk, 0.077 * d, 0.091, 0, 0.092, 0.038, 0.037, 0, 0, d * 0.514)
    wings.add('fruit', '#ffff69', 0, 0, 0, 0.066, 0.093, 0.071)
    const firefly = light(wings)
    root.add(gold, berry, cocoa, firefly)
    setLamp = (lamp) => {
      gold.visible = lamp !== 'rose'
      berry.visible = lamp === 'rose'
    }
    update = (t) =>
      firefly.position.set(
        -0.142 + 0.205 * cos(t * 1.668),
        1.961 + 0.102 * sin(t * 2.246),
        -1.314 + 0.141 * sin(t),
      )
  }
  if (id === 'bakery' || id === 'snow') {
    const snow = id === 'snow'
    if (snow) winter(s)
    else pastryStall(s)
    if (snow) porthole(s, lit, -3.583, 0.831, 'cloud')
    porthole(s, lit, 3.583, 0.831, 'sun')
    const flame = oven(s, lit, snow ? 0 : -3.481)
    root.add(flame.fire)
    update = flame.update
  }
  if (id === 'baths') {
    porthole(s, lit, 0, 1.224)
    for (const d of side) porthole(s, lit, d * 3.538, 0.77, 'stars')
    const pearl = springBaths(s)
    root.add(pearl)
    update = (t) => (pearl.position.y = 1.548 + 0.052 * sin(t * 2.6))
  }
  if (id === 'hollow') {
    porthole(s, lit, 3.609, 0.789)
    const star = readingNook(s, lit)
    root.add(star)
    update = (t) => {
      star.position.y = 1.825 + 0.086 * sin(t * 2.467)
      star.rotation.z = 0.192 * sin(t * 1.917)
    }
  }
  if (id === 'tea') {
    porthole(s, lit, 0, 1.207)
    const petals = orchard(s)
    root.add(petals)
    update = (t) => petals.position.set(0.182 * sin(t * 1.216), 0.327 * cos(t * 1.528), 0)
  }
  if (id === 'moon') {
    porthole(s, lit, 0, 1.361)
    const scope = observatory(s, lit)
    root.add(scope)
    update = (t) => (scope.rotation.z = 0.433 + 0.066 * sin(0.873 * t))
  }
  root.add(s.build(), light(lit))
  const resident = id === 'attic' || guestRoom || gallery ? undefined : makeResident(id)
  if (resident) {
    const { x, z } = residentPosition(id)
    resident.root.position.set(x, 0.012, z)
    resident.root.rotation.y = -Math.sign(x) * 0.35
    root.add(resident.root)
  }
  return {
    root,
    setLamp,
    guestRoom,
    gallery,
    update(t: number) {
      update(t)
      resident?.update(t)
    },
  }
}
