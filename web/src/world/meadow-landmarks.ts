import { Shapes } from './shapes'
import { flower, strawberry } from './garden'
import { point, type Point } from './layout'

const { PI, cos, sin } = Math
const cream = '#fff1c6', mint = '#458675', wood = '#a05b35', red = '#e54a42', gold = '#ffbf42'

export function wateringCan(full: boolean) {
  const b = new Shapes(), blue = '#60b9c8'
  b.add('post', blue, 0, 0.346, 0, 0.387, 0.676, 0.387)
  b.add('post', full ? '#a1f6ff' : '#287e87', 0, 0.689, 0, 0.343, 0.022, 0.343)
  b.add('ring', blue, 0, 0.675, 0, 0.39, 0.43, 0.297)
  const side = full ? 1 : -1
  b.beam(blue, side * 0.268, 0.196, 0, side * 0.831, 0.806, 0, 0.102)
  b.add('post', gold, side * 0.813, 0.811, 0, 0.169, 0.092, 0.169, 0, 0, -side * 0.74)
  flower(b, 0, 0.362, 0.375, 0.194, cream, gold, 1.52)
  return b.build(!full)
}

export function berryBasket(count = 3) {
  const b = new Shapes()
  b.add('stem', '#b86531', 0, 0.302, 0, 0.54, 0.526, 0.436, PI)
  for (const y of [0.106, 0.249, 0.392, 0.539]) {
    const r = 0.424 + y * 0.229
    b.add('post', '#efab54', 0, y, 0, r, 0.081, r * 0.84)
  }
  for (let i = -1; i < count - 1; i++) strawberry(b, i * 0.316, 0.64 - 0.05 * i * i, 0.137 * cos(i * 2), 0.18)
  b.add('ring', wood, 0, 0.55, 0, 0.533, 0.66, 0.355)
  return b.build(false)
}

export function trailSign(at: Point, toInn = false) {
  const b = new Shapes()
  const dir = toInn ? -1 : 1
  b.add('post', wood, 0, 1.03, 0, 0.14, 2.06, 0.14)
  b.add('timber', '#96502a', 0, 1.52, 0, 1.88, 0.85, 0.25)
  b.add('timber', '#f5ba71', 0, 1.53, 0.09, 1.81, 0.78, 0.16)
  b.add('timber', mint, 0, 1.53, 0.157, 1.63, 0.63, 0.079)
  b.add('timber', cream, dir * 0.23, 1.53, 0.225, 0.66, 0.1, 0.085)
  for (const s of [-1, 1])
    b.add('timber', cream, dir * 0.48, 1.53 + s * 0.095, 0.227, 0.34, 0.105, 0.086, 0, 0, -dir * s * 0.68)
  if (toInn) {
    b.add('timber', cream, 0.41, 1.5, 0.223, 0.4, 0.36, 0.09)
    b.add('pine', red, 0.41, 1.74, 0.244, 0.34, 0.29, 0.15)
    b.add('timber', wood, 0.41, 1.424, 0.27, 0.153, 0.21, 0.052)
  } else strawberry(b, -0.416, 1.51, 0.253, 0.205)
  for (const s of [-1, 1]) {
    b.add('leaf', '#70a345', s * 0.338, 0.242, 0, 0.462, 0.354, 0.41)
    flower(b, s * 0.45, 0.51, 0.25, 0.2, cream, gold)
    strawberry(b, s * 0.21, 0.31, 0.42, 0.14)
  }
  const sign = b.build()
  sign.position.set(at.x, 0, at.z)
  sign.rotation.y = -dir * 0.26
  return sign
}

function arch(b: Shapes, x: number, y: number, z: number, r: number, color: string) {
  b.add('post', color, x, y, z, r, 0.16, r, PI / 2)
  b.add('timber', color, x, y / 2, z, r * 2, y + 0.12, 0.15)
}

export function glasshouse() {
  const frame = new Shapes(), old = new Shapes(), fixed = new Shapes()
  const pane = '#7ccac1', light = '#b2ecdb', trim = '#ffecbd'
  frame.add('timber', '#ad6847', 0, 0.22, 0, 6.08, 0.48, 3.87)
  for (const side of [-1, 1]) {
    const x = side * 2.865
    frame.add('timber', mint, x, 1.14, 0, 0.18, 2.2, 3.7)
    frame.add('timber', trim, x, 2.31, 0, 0.24, 0.17, 4.04)
    for (let j = -2; j <= 2; j++) {
      const z = j * 0.957
      const pitch = side * -0.46365
      frame.add('timber', mint, side * 1.485, 3.1, z, 3.47, 0.18, 0.14, 0, 0, pitch)
      frame.add('post', cream, x, 1.35, z, 0.101, 2, 0.101)
      if (j === 2) continue
      for (let k = 0; k < 2; k++) {
        const xx = side * (0.74 + k * 1.48)
        const y = 3.474 - k * 0.74
        const intact = (j + k + side * 2) % 3 === 0 || (k && j === -2)
        const set = intact ? frame : fixed
        set.add('box', (j + k) % 2 ? pane : light, xx, y, z + 0.48, 1.64, 0.079, 0.96, 0, 0, pitch)
        set.add('box', '#e1fff0', xx, y + 0.047, z + 0.19, 1.48, 0.025, 0.051, 0, 0, pitch)
      }
    }
    frame.add('timber', cream, side * 1.49, 3.15, 0, 0.079, 0.09, 4.04)
    for (const z of [-1.86, 1.86]) {
      frame.add('timber', mint, 0, 2.31, z, 5.94, 0.21, 0.2)
      for (let j = 0; j < 3; j++) {
        const x = side * (1.12 + 0.707 * j)
        const height = 0.812 - j * 0.354
        frame.add('box', j % 2 ? '#68b3aa' : pane, x, 1.36, z, 0.69, 1.72, 0.11)
        frame.add('box', light, x, 2.31 + height / 2, z, 0.696, height - 0.07, 0.092)
        frame.add('timber', cream, x + side * 0.351, 1.35 + height / 2, z + 0.071, 0.087, 1.94 + height, 0.112)
        if (z > 0) frame.add('box', '#dcf8e4', x, 1.59, 1.93, 0.071, 0.58, 0.027, 0, 0, -0.48)
      }
    }
    frame.add('timber', trim, side * 1.825, 1.27, 1.96, 2.13, 0.081, 0.084)
    frame.add('timber', mint, side * 1.848, 0.488, 1.95, 2.17, 0.154, 0.182)
    frame.add('timber', '#ab643f', side * 1.854, 0.56, 2.15, 1.83, 0.41, 0.54)
    for (let i = 0; i < 6; i++) {
      const x = side * (1.14 + i * 0.294)
      old.add('leaf', '#929641', x, 0.746, 2.18, 0.21, 0.18, 0.23)
      fixed.add('leaf', '#579346', x, 0.79, 2.19, 0.25, 0.3, 0.22)
      if (i % 2) strawberry(fixed, x, 0.86, 2.4, 0.166)
      else flower(fixed, x, 1.02, 2.3, 0.206, cream, gold, 1)
    }
    old.add('timber', '#be8851', 0, 1.14, 2.218 + side * 0.05, 2.21, 0.31, 0.1, 0, 0, side * 0.65)
    for (let j = 0; j < 10; j++) {
      const x = side * (2.8 - 0.089 * j), y = 2.47 + j * 0.038
      old.add('leaf', j % 2 ? '#739c39' : '#517945', x, y, 1.994, 0.21, 0.22, 0.23)
      if (j % 3 === 0) old.add('leaf', '#72903b', x, y - 0.32, 2, 0.117, 0.35, 0.14)
    }
    frame.add('timber', cream, side * 1.52, 3.145, 2.004, 3.48, 0.156, 0.165, 0, 0, -side * 0.46365)
    frame.add('leaf', gold, side * 3.036, 2.39, 2.004, 0.146, 0.146, 0.146)
  }
  frame.add('timber', mint, 0, 3.88, 0, 0.21, 0.21, 4.2)
  frame.add('timber', '#4b877d', 0, 1.841, 1.86, 1.58, 3.68, 0.14)
  arch(frame, 0, 1.48, 2, 0.86, cream)
  arch(frame, 0, 1.46, 2.08, 0.733, '#b45a39')
  arch(fixed, 0, 1.43, 2.16, 0.655, '#32856f')
  fixed.add('ring', gold, 0, 1.551, 2.247, 0.405, 0.405, 0.259)
  fixed.add('post', light, 0, 1.551, 2.25, 0.31, 0.06, 0.31, PI / 2)
  fixed.add('fruit', gold, 0.44, 0.892, 2.304, 0.094, 0.094, 0.087)
  frame.add('ring', cream, 0, 3.048, 2.005, 0.541, 0.541, 0.446)
  strawberry(frame, 0, 3.04, 2.103, 0.323)
  frame.add('leaf', gold, 0, 3.981, 2, 0.153, 0.209, 0.153)
  return { frame: frame.build(), old: old.build(), fixed: fixed.build() }
}

export function flourMill() {
  const b = new Shapes(), sails = new Shapes(), tied = new Shapes(), flour = new Shapes()
  b.add('stem', '#ffe5b6', 0, 2.12, 0, 1.67, 4.24, 1.67)
  b.add('post', '#ba6644', 0, 0.284, 0, 1.704, 0.6, 1.704)
  for (const [i, color] of ['#aa3930', '#d84436', '#ec5c43'].entries()) {
    const r = 1.91 - 0.427 * i
    b.add('pine', color, 0, 4.8 + 0.44 * i, 0, r, 1.74, r)
    b.add('ring', '#ff9265', 0, 3.988 + 0.44 * i, 0, r * 1.078, r * 1.078, 0.52, PI / 2)
  }
  b.add('post', wood, 0, 6.54, 0, 0.061, 0.83, 0.061)
  b.add('timber', '#ffbe3c', 0.43, 6.76, 0, 0.85, 0.417, 0.062, 0, 0.18, 0.061)
  b.add('fruit', gold, 0, 7.038, 0, 0.117, 0.117, 0.117)
  arch(b, 0, 1.029, 1.566, 0.652, wood)
  arch(b, 0, 1.013, 1.673, 0.529, '#479384')
  b.add('fruit', gold, 0.33, 0.775, 1.758, 0.082, 0.082, 0.082)
  for (const s of [-1, 1]) {
    b.add('post', '#583d35', s * 1.014, 2.252, 1.087, 0.309, 0.166, 0.309, PI / 2)
    b.add('ring', wood, s * 1.014, 2.252, 1.178, 0.36, 0.36, 0.34)
    b.add('timber', cream, s * 1.014, 2.252, 1.215, 0.058, 0.572, 0.057)
    b.add('timber', cream, s * 1.014, 2.252, 1.215, 0.565, 0.058, 0.057)
    for (let i = 0; i < 4; i++) {
      const x = s * (1.13 + i * 0.214)
      b.add('leaf', '#68963e', x, 0.283, 1.076, 0.326, 0.415, 0.346)
      flower(b, x, 0.636, 1.244, 0.174, i % 2 ? cream : gold, '#e7892b')
    }
    flour.add('fruit', '#ffdd9f', s * 0.942, 0.31, 1.784, 0.344, 0.441, 0.336)
    flour.add('stem', cream, s * 0.942, 0.724, 1.784, 0.183, 0.195, 0.183, PI)
    flour.add('post', red, s * 0.942, 0.665, 1.784, 0.142, 0.075, 0.142)
  }
  for (let j = 0; j < 4; j++) {
    const a = j * PI / 2
    const blade = (color: string, x: number, y: number, z: number, w: number, h: number) =>
      sails.add('timber', color, x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z, w, h, 0.083, 0, 0, a)
    blade(wood, 0, 1.44, 0, 0.133, 2.94)
    blade(cream, 0.36, 1.97, 0, 0.651, 1.742)
    blade('#d28b48', 0.686, 1.973, 0, 0.075, 1.79)
    for (let i = 0; i < 5; i++) blade('#e6b36a', 0.36, 1.113 + i * 0.436, 0.051, 0.724, 0.069)
    blade(red, 0.358, 2.624, 0.051, 0.632, 0.319)
  }
  sails.add('post', wood, 0, 0, -0.32, 0.388, 1.032, 0.388, PI / 2)
  sails.add('fruit', gold, 0, 0, 0.167, 0.293, 0.293, 0.232)
  tied.beam(red, -1.44, 1.31, 2.05, 1.44, 1.31, 2.05, 0.065)
  for (const s of [-1, 1]) tied.add('ring', red, s * 0.17, 1.358, 2.129, 0.228, 0.155, 0.252, 0, 0, s * 0.45)
  const rotor = sails.build(false)
  rotor.position.set(0, 3.64, 1.923)
  return { tower: b.build(), rotor, tied: tied.build(), flour: flour.build() }
}

export function berryBeds() {
  const beds = new Shapes(), leaves = new Shapes(), blooms = new Shapes(), fruit = new Shapes()
  for (let j = -1; j <= 1; j++) {
    const z = j * 1.103
    beds.add('timber', '#aa6540', 0, 0.128, z, 5.43, 0.333, 0.977)
    beds.add('timber', '#6e412d', 0, 0.274, z, 5.23, 0.17, 0.786)
    for (const side of [-1, 1])
      beds.add('timber', '#ecad68', 0, 0.288, z + side * 0.444, 5.51, 0.153, 0.117)
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.742
      for (let k = 0; k < 5; k++) {
        const a = k * PI * 0.4 + j + i
        leaves.add('leaf', k % 2 ? '#45873e' : '#79ae39', x + 0.205 * sin(a), 0.484, z + 0.205 * cos(a),
          0.183, 0.092, 0.269, -0.45, a)
      }
      flower(blooms, x - 0.121, 0.732, z + 0.054, 0.189, cream, gold)
      strawberry(fruit, x + 0.139, 0.607, z + 0.199, 0.218)
    }
  }
  return { beds: beds.build(), leaves: leaves.build(), blooms: blooms.build(false), fruit: fruit.build() }
}

export function picnicBuns() {
  const b = new Shapes()
  b.add('post', '#fff1c9', 0, 0.136, 0, 0.58, 0.145, 0.58)
  b.add('ring', mint, 0, 0.201, 0, 0.61, 0.61, 0.23, PI / 2)
  for (const { x, z } of [point(-0.242, 0.127), point(0.218, 0.135), point(0, -0.224)]) {
    b.add('fruit', '#e48638', x, 0.323, z, 0.23, 0.172, 0.22)
    b.add('leaf', red, x, 0.487, z + 0.033, 0.098, 0.021, 0.079)
    for (let i = -1; i <= 1; i++) b.add('petal', cream, x + i * 0.09, 0.464, z - 0.085 + i * i * 0.025, 0.04, 0.033, 0.041)
  }
  return b.build(false)
}
