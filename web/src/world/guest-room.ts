import * as T from 'three'
import { furniture, type Album, type Furnishing, type Guest } from '../game/album'
import { flower } from './garden'
import { lightFixtures } from './interior'
import { Shapes } from './shapes'
import { shell } from './treasures'

const cream = '#ffefd0', gold = '#ffc54d', oak = '#ab6034', maple = '#de9046', ink = '#492332'
const sides = [-1, 1]
const { PI, cos, sin } = Math

function quilt(style: number) {
  const s = new Shapes()
  const [base, trim, pattern] = [
    ['#db4744', '#ffb99b', '#fff2ce'],
    ['#329e93', '#84d9b8', '#ffeed9'],
    ['#393674', '#625499', '#ffd663'],
  ][style]
  s.add('timber', base, -3.03, 0.79, -1.45, 2.37, 0.48, 2.18)
  s.add('timber', trim, -3.03, 1.01, -2.23, 2.35, 0.197, 0.42)
  for (let i = -2; i <= 2; i++) {
    const x = -3.03 + i * 0.426
    s.add('leaf', trim, x, 0.69, -0.41, 0.235, 0.177, 0.09)
    for (let j = 0; j < 3; j++) {
      const z = -1.73 + j * 0.45
      if (style === 0) {
        s.add('box', (i + j) % 2 ? trim : j === 1 ? base : pattern, x, 1.035, z, 0.424, 0.014, 0.45)
      } else if ((i + j) % 2 === 0) {
        if (style === 1) {
          for (const d of sides)
            s.add('leaf', pattern, x + 0.079 * d, 1.04, z, 0.076, 0.019, 0.16, 0, -d * 0.65)
        } else {
          for (let k = 0; k < 3; k++)
            s.add('petal', pattern, x, 1.041, z, 0.055, 0.02, 0.156, 0, k * PI / 3)
        }
      }
    }
  }
  return s.build()
}

function lamp(style: number) {
  const b = new Shapes(), lit = new Shapes()
  b.add('post', oak, 0, 0.06, 0, 0.46, 0.12, 0.46)
  b.add('post', gold, 0, 0.14, 0, 0.39, 0.079, 0.39)
  if (!style) {
    lit.add('fruit', '#ffe071', 0, 0.6, 0, 0.4, 0.53, 0.4)
    for (let j = 0; j < 2; j++)
      b.add('post', maple, 0, 0.36 + 0.4 * j, 0, 0.409, 0.063, 0.409)
    b.add('leaf', oak, 0, 1.02, 0, 0.41, 0.15, 0.41)
    b.add('ring', gold, 0, 1.21, 0, 0.23, 0.23, 0.23)
  } else if (style === 1) {
    shell(b, 0, 0.34, -0.08, 1.09)
    lit.add('fruit', '#97fff5', 0, 0.49, 0.19, 0.296, 0.296, 0.296)
  } else {
    b.add('post', '#503462', 0, 0.32, 0, 0.112, 0.4, 0.112)
    for (let i = 0; i < 5; i++) {
      const a = 2 * i * PI / 5
      lit.add('leaf', '#fff4a1', 0.19 * sin(a), 0.87 + 0.19 * cos(a), 0, 0.176, 0.36, 0.16, 0, 0, -a)
    }
    b.add('ring', gold, 0, 0.88, -0.12, 0.72, 0.72, 0.26)
  }
  const obj = b.build()
  obj.add(lightFixtures(lit))
  obj.position.set(-0.96, 0.89, -1.38)
  return obj
}

function table(style: number) {
  const s = new Shapes()
  if (!style) {
    s.add('fruit', '#297e7e', 0, 0.31, -0.24, 0.4, 0.34, 0.37)
    s.add('post', gold, 0, 0.61, -0.24, 0.23, 0.067, 0.23)
    s.add('fruit', '#297e7e', 0, 0.7, -0.24, 0.074, 0.09, 0.074)
    s.add('ring', maple, 0.39, 0.34, -0.24, 0.24, 0.24, 0.24)
    s.beam('#297e7e', -0.25, 0.26, -0.24, -0.64, 0.56, -0.24, 0.119)
    for (const d of sides) {
      s.add('post', cream, 0.41 * d, 0.04, 0.35, 0.26, 0.07, 0.26)
      s.add('post', '#ee855c', 0.41 * d, 0.22, 0.35, 0.178, 0.32, 0.178)
      s.add('post', '#80442e', 0.41 * d, 0.377, 0.35, 0.147, 0.03, 0.147)
      s.add('ring', cream, 0.61 * d, 0.22, 0.35, 0.11, 0.114, 0.11)
    }
  } else if (style === 1) {
    s.add('fruit', '#468aca', 0, 0.32, 0, 0.36, 0.37, 0.36)
    s.add('post', '#357999', 0, 0.57, 0, 0.18, 0.27, 0.18)
    for (let i = 0; i < 9; i++) {
      const x = 0.43 * sin(i * 2.4), z = 0.32 * cos(i * 2.4)
      const y = 1.06 + sin(i * 3.1) * 0.24 - 0.4 * z
      s.beam('#62873a', 0, 0.51, 0, x, y, z, 0.023)
      flower(s, x, y, z, 0.239, '#fff6e5', gold, 1.05)
    }
  } else {
    for (let j = 0; j < 3; j++) {
      const c = ['#328591', '#e8ac3a', '#b3454e'][j]
      const x = j === 1 ? 0.1 : -0.12
      for (const d of sides)
        s.add('timber', c, x, 0.14 + j * 0.28 + d * 0.12, 0, 1.1, 0.056, 0.83)
      s.add('timber', cream, x, 0.14 + j * 0.28, 0, 1, 0.23, 0.78)
      s.add('timber', c, x - 0.49, 0.14 + j * 0.28, 0, 0.15, 0.28, 0.83)
    }
    s.add('timber', gold, -0.12, 0.85, 0, 0.34, 0.029, 0.33, 0, PI / 4)
    s.add('timber', '#ed5533', 0.29, 0.646, 0.415, 0.14, 0.25, 0.038)
  }
  const obj = s.build()
  obj.position.set(3.16, 0.98, -1.66)
  return obj
}

function traveller(id: Guest) {
  const bunny = id === 'clover', owl = id === 'dusk'
  const fur = bunny ? '#ffe6bd' : owl ? '#7c5386' : '#92cfd2'
  const blush = bunny ? '#ff9d83' : '#f3978c'
  const s = new Shapes(), face = new Shapes(), eyes = new Shapes()
  s.add('fruit', fur, 0, 0.58, 0, 0.5, 0.59, 0.41)
  s.add('fruit', cream, 0, 0.54, 0.16, 0.41, 0.48, 0.31)
  face.add('fruit', fur, 0, 0, 0, 0.614, 0.575, 0.52)
  for (const d of sides) {
    s.add('leaf', fur, d * 0.438, 0.56, 0.086, 0.155, 0.34, 0.18, 0.22, 0, d * 0.39)
    s.add('fruit', owl ? gold : fur, d * 0.236, 0.12, 0.083, 0.205, 0.12, 0.257)
    if (bunny) {
      face.add('fruit', fur, d * 0.282, 0.625, 0, 0.175, 0.55, 0.16, 0.03, 0, -d * 0.28)
      face.add('leaf', '#fca498', d * 0.288, 0.672, 0.085, 0.107, 0.39, 0.1, 0.03, 0, -d * 0.28)
    } else if (owl) {
      face.add('pine', fur, d * 0.37, 0.46, 0, 0.224, 0.45, 0.22, 0, 0, -d * 0.43)
      face.add('fruit', cream, d * 0.209, 0.035, 0.301, 0.313, 0.338, 0.205)
      face.add('ring', gold, d * 0.237, 0.02, 0.49, 0.282, 0.282, 0.156)
    } else {
      face.add('fruit', cream, d * 0.102, -0.132, 0.474, 0.17, 0.132, 0.086)
      for (const j of [-1, 0, 1])
        face.beam(ink, d * 0.16, -0.14 + j * 0.03, 0.552, 0.51 * d, -0.19 + j * 0.102, 0.547, 0.009)
    }
    eyes.add('fruit', ink, d * 0.236, 0.016, 0.47, 0.076, owl ? 0.128 : 0.098, 0.054)
    eyes.add('petal', '#fffdf5', d * 0.236 + 0.018, 0.059, 0.518, 0.021, 0.026, 0.016)
    face.add('leaf', blush, d * 0.353, -0.102, 0.403, 0.079, 0.043, 0.034, 0, d * 0.49)
  }
  face.add(owl ? 'pine' : 'leaf', owl ? gold : bunny ? '#be694f' : ink, 0, -0.079, 0.547,
    0.073, owl ? 0.19 : 0.052, 0.062, PI)
  if (bunny) {
    face.add('fruit', '#49857d', 0, 0.49, 0, 0.446, 0.19, 0.43)
    face.add('leaf', '#2c625c', 0, 0.395, 0.31, 0.373, 0.052, 0.263)
    face.add('fruit', gold, 0, 0.498, 0.418, 0.083, 0.082, 0.026)
    s.beam(oak, -0.298, 0.861, 0.31, 0.32, 0.414, 0.421, 0.053)
    s.add('timber', '#af5634', 0.28, 0.42, 0.407, 0.43, 0.334, 0.21)
    s.add('timber', cream, 0.28, 0.457, 0.52, 0.262, 0.174, 0.02)
    s.add('fruit', '#df4433', 0.28, 0.454, 0.539, 0.04, 0.04, 0.016)
  } else if (!owl) {
    shell(face, -0.343, 0.36, 0.27, 0.57)
  }
  const root = s.build(false), head = face.build(false), blink = eyes.build(false)
  head.add(blink)
  root.add(head)
  root.position.set(0.99, 0.022, -0.63)
  root.scale.setScalar(1.12)
  return {
    root,
    update(t: number) {
      head.position.y = 1.24 + 0.032 * sin(t * 2.21)
      head.rotation.set(-0.29, 0.13 * sin(t * 1.2), 0.047 * cos(t * 1.68))
      blink.scale.y = Math.min(1, Math.abs(t % 4 - 2) * 9)
    },
  }
}

export function makeGuestRoom() {
  const s = new Shapes()
  // Rounded bed, bedside locker, and a round breakfast table.
  for (const d of sides) {
    for (const z of [-0.48, -3.08]) {
      s.add('post', oak, -3.03 + d * 1.11, 0.5, z, 0.125, 0.94, 0.125)
      s.add('fruit', gold, -3.03 + d * 1.11, 0.96, z, 0.155, 0.155, 0.155)
    }
    s.add('timber', cream, -3.03 + d * 0.52, 1.035, -2.74, 0.99, 0.38, 0.692, 0.24, d * 0.06)
  }
  s.add('timber', oak, -3.03, 0.398, -1.83, 2.38, 0.236, 2.92)
  s.add('timber', maple, -3.03, 1.02, -3.24, 2.44, 1.23, 0.24)
  s.add('timber', cream, -3.03, 0.656, -1.86, 2.29, 0.36, 2.73)
  s.add('timber', oak, -0.96, 0.427, -1.38, 1.207, 0.816, 1.16)
  for (const y of [0.24, 0.603]) {
    s.add('timber', maple, -0.96, y, -0.79, 0.996, 0.3, 0.12)
    s.add('fruit', gold, -0.96, y, -0.72, 0.068, 0.068, 0.068)
  }
  s.add('timber', maple, -0.96, 0.813, -1.38, 1.35, 0.15, 1.23)
  for (const [y, w, h, color] of [[0.093, 0.64, 0.136, oak], [0.46, 0.168, 0.75, oak],
    [0.86, 1.08, 0.165, maple], [0.965, 0.81, 0.038, cream]] as const)
    s.add('post', color, 3.16, y, -1.66, w, h, w)
  for (const d of sides) {
    s.add('post', oak, 3.16 + d * 1.27, 0.285, -0.895, 0.16, 0.53, 0.16)
    s.add('fruit', '#388776', 3.16 + d * 1.27, 0.55, -0.895, 0.43, 0.164, 0.43)
  }
  const root = s.build()
  const stand = new Shapes()
  stand.add('post', oak, 0.996, 0.35, -0.92, 0.24, 0.66, 0.24)
  stand.add('post', maple, 0.996, 0.75, -0.92, 0.565, 0.17, 0.565)
  stand.add('post', ink, 0.996, 0.89, -0.92, 0.4, 0.11, 0.4)
  stand.add('fruit', gold, 0.996, 0.965, -0.92, 0.349, 0.287, 0.349)
  stand.add('post', oak, 0.996, 1.32, -0.92, 0.042, 0.193, 0.042)
  stand.add('post', gold, 0.996, 1.4, -0.92, 0.105, 0.071, 0.105)
  const bell = stand.build()
  root.add(bell)
  const options: Record<Furnishing, T.Group[]> = {
    quilt: [0, 1, 2].map(quilt),
    lamp: [0, 1, 2].map(lamp),
    table: [0, 1, 2].map(table),
  }
  for (const key of furniture) root.add(...options[key])
  const guests = { clover: traveller('clover'), pebble: traveller('pebble'), dusk: traveller('dusk') }
  for (const actor of Object.values(guests)) root.add(actor.root)
  let host: ReturnType<typeof traveller> | undefined
  return {
    root,
    refresh(a: Album) {
      let changed = false
      for (const key of furniture) {
        const next = options[key][a.decor[key]]
        if (!next.visible) changed = true
        for (const variant of options[key]) variant.visible = variant === next
      }
      const next = a.guest ? guests[a.guest] : undefined
      changed ||= next !== host
      host = next
      bell.visible = !host
      for (const actor of Object.values(guests)) actor.root.visible = actor === host
      return changed
    },
    update(t: number) { host?.update(t) },
  }
}
