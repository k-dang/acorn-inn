import * as T from 'three'
import { Shapes } from './shapes'
import { randomSequence, roomExit, runnerHalfWidth } from './layout'
import { flower } from './garden'

const { sin, cos, PI } = Math
const turn = PI * 2
const oak = '#ba6e3b',
  maple = '#e19a54',
  walnut = '#80432b',
  cocoa = '#582c23'
const cream = '#ffe2a0',
  gold = '#ffbd4c',
  berry = '#cc4935',
  green = '#357166'
const sides = [-1, 1]
const textiles: Record<string, [string, string]> = {
  lobby: ['#b55335', green],
  gallery: ['#377d74', '#d09543'],
  guest: ['#397f77', '#37665b'],
  attic: ['#397d78', '#315a58'],
  bakery: ['#c74736', '#7f3630'],
  baths: ['#2799a2', '#34797f'],
  hollow: ['#844066', '#612f59'],
  tea: ['#c94b6a', '#9a465f'],
  snow: ['#355f9e', '#334b79'],
  moon: ['#434591', '#313663'],
}

function painted(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function floors(root: T.Group) {
  const rng = randomSequence(1212)
  const grain = painted(1536, 1024, (g) => {
    g.fillStyle = walnut
    g.fillRect(0, 0, 1536, 1024)
    for (let i = 0; i < 16; i++) {
      const y = i * 64
      const offset = Math.floor(rng() * 512)
      for (let x = -offset; x < 1536; x += 512) {
        const glow = g.createLinearGradient(x, y, x, y + 64)
        const wood = ['#bf734b', '#cd8150', '#c97b48', '#d28b59', '#c07546'][Math.floor(rng() * 5)]
        glow.addColorStop(0, '#f2ae72')
        glow.addColorStop(0.05, wood)
        glow.addColorStop(0.91, wood)
        glow.addColorStop(1, '#9f5634')
        g.fillStyle = glow
        g.fillRect(x + 1, y + 0.5, 510, 63)
        for (let j = 0; j < 33; j++) {
          g.beginPath()
          const u = x + rng() * 392,
            v = y + rng() * 58
          g.moveTo(u, v)
          g.quadraticCurveTo(u + 50, v + rng() * 9, u + 114, v + 1)
          g.lineWidth = 0.5 + rng() * 2
          g.strokeStyle = j % 2 ? '#743d2713' : '#ffdfac14'
          g.stroke()
        }
      }
    }
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.repeat.set(4, 4)
  grain.offset.x = 0.5
  const boards = new T.PlaneGeometry(48, 32, 96)
  const vertices = boards.attributes.position
  const tint = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3)
  for (let i = 0; i < vertices.count; i++) {
    const x = Math.abs(vertices.getX(i))
    const shadow =
      1 - 0.78 * T.MathUtils.smoothstep(x, 3.85, 6.05) - 0.15 * T.MathUtils.smoothstep(x, 6, 11.6)
    tint.setXYZ(i, shadow, shadow ** 1.2, shadow ** 1.13)
  }
  boards.setAttribute('color', tint)
  const floor = new T.Mesh(boards, new T.MeshLambertMaterial({ map: grain, vertexColors: true }))
  floor.rotation.x = -PI / 2
  floor.position.z = 11.6
  floor.receiveShadow = true
  root.add(floor)
  // Keep the stitching on its own layer so changing rooms only recolors the yarn.
  const motif = painted(1024, 640, (g) => {
    g.translate(512, 320)
    for (const r of [0.986, 0.951, 0.84, 0.816]) {
      g.beginPath()
      g.ellipse(0, 0, 512 * r, 320 * r, 0, 0, turn)
      g.lineWidth = r === 0.951 ? 7 : 3
      g.strokeStyle = r === 0.986 ? '#7b3228' : '#ffce78'
      g.stroke()
    }
    for (let i = 0; i < 52; i++) {
      const a = (turn * i) / 52
      g.beginPath()
      g.ellipse(cos(a) * 459, sin(a) * 286, i % 2 ? 5 : 13, 5, a, 0, turn)
      g.fillStyle = cream
      g.fill()
    }
    g.rotate(-0.31)
    function oval(color: string, x: number, y: number, rx: number, ry: number, angle = 0) {
      g.fillStyle = color
      g.beginPath()
      g.ellipse(x, y, rx, ry, angle, 0, turn)
      g.fill()
    }
    oval('#873728', 0, 41, 102, 136)
    oval('#ffbb59', 0, 33, 101, 133)
    oval('#ffe09e', -65, 56, 13, 39, -0.25)
    oval('#66311e', -1, -113, 12, 39, -0.2)
    oval('#99bf59', 45, -140, 63, 24, -0.5)
    oval('#763b26', 0, -65, 119, 54)
    oval('#763b26', 0, -42, 120, 22)
    for (let j = -3; j <= 3; j++) oval('#b36739', j * 28, -59, 8, 14, 0.45)
    for (let j = 0; j < 53000; j++) {
      g.fillStyle = j % 2 ? '#fff5d514' : '#63141419'
      g.fillRect((rng() - 0.5) * 1250, (rng() - 0.5) * 1080, 2, 2)
    }
  })
  const rug = new T.Mesh(new T.CircleGeometry(1, 96), new T.MeshLambertMaterial({ color: textiles.lobby[0] }))
  rug.scale.set(2.88, 1.66, 1)
  rug.rotation.x = -PI / 2
  rug.position.set(0, 0.019, 1.91)
  rug.receiveShadow = true
  const seam = new T.Mesh(
    rug.geometry,
    new T.MeshLambertMaterial({ map: motif, transparent: true, depthWrite: false }),
  )
  seam.receiveShadow = true
  seam.position.z = 0.002
  rug.add(seam)
  const runner = new T.Mesh(new T.PlaneGeometry(2 * runnerHalfWidth, 24.6), new T.MeshLambertMaterial({ color: green }))
  runner.rotation.x = -PI / 2
  runner.position.set(0, 0.01, 15.13)
  runner.receiveShadow = true
  root.add(rug, runner)
  return { rug, runner }
}

function plant(s: Shapes, x: number, y: number, z: number, r: number, shade: string, blooms = false) {
  s.add('stem', shade, x, y + 0.51 * r, z, r, r, r, PI)
  s.add('post', shade, x, y + 0.94 * r, z, 1.06 * r, 0.21 * r, 1.06 * r)
  s.add('post', cocoa, x, y + 1.06 * r, z, 0.95 * r, 0.055 * r, 0.95 * r)
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      q = i % 2 ? 0.75 : 0.34
    s.add(
      'leaf',
      ['#80ad39', '#4e833e', '#abc640', '#599d59'][i % 4],
      x + r * q * sin(a),
      y + r * (1.57 - q * 0.18),
      z + r * q * cos(a),
      r * 0.37,
      r * 0.89,
      r * 0.28,
      q * 1.39,
      a,
    )
  }
  if (blooms)
    for (let i = 0; i < 4; i++) {
      const a = 1.57 * i + 0.39
      flower(
        s,
        x + 0.59 * r * cos(a),
        y + (2.12 + 0.41 * cos(a)) * r,
        z + 0.57 * r * sin(a),
        0.48 * r,
        i % 2 ? '#ff957b' : '#fff7d4',
        gold,
        1.06,
      )
    }
}

export function lightFixtures(s: Shapes) {
  const group = s.build(false)
  const unlit = new T.MeshBasicMaterial()
  for (const mesh of group.children) if (mesh instanceof T.Mesh) mesh.material = unlit
  return group
}

export function lantern(s: Shapes, lit: Shapes, x: number, y: number, z: number, r: number) {
  s.add('post', cocoa, x, y + 0.15 * r, z, r, 0.3 * r, r)
  lit.add('post', '#fff1b8', x, y + 1.08 * r, z, 0.83 * r, 1.63 * r, 0.83 * r)
  for (let i = 0; i < 6; i++) {
    const a = (i * turn) / 6
    s.add(
      'stem',
      walnut,
      x + 0.86 * r * sin(a),
      y + 1.1 * r,
      z + 0.86 * r * cos(a),
      0.064 * r,
      1.72 * r,
      0.064 * r,
    )
  }
  s.add('post', walnut, x, y + 1.91 * r, z, 1.06 * r, 0.21 * r, 1.06 * r)
  s.add('pine', oak, x, y + 2.31 * r, z, 1.1 * r, 0.73 * r, 1.1 * r)
  s.add('ring', gold, x, y + 2.87 * r, z, 0.34 * r, 0.37 * r, 0.31 * r)
}

function acorn(s: Shapes, x: number, y: number, z: number, r: number) {
  s.add('fruit', maple, x, y - 0.19 * r, z, 0.81 * r, 0.92 * r, 0.37 * r)
  s.add('leaf', walnut, x, y + 0.32 * r, z, 0.99 * r, 0.45 * r, 0.41 * r)
  s.add('stem', cocoa, x, y + 0.87 * r, z, 0.097 * r, 0.42 * r, 0.1 * r, 0, 0, 0.27)
  s.add('leaf', '#8bae36', x + 0.31 * r, y + 0.91 * r, z + 0.08 * r, 0.49 * r, 0.18 * r, 0.14 * r, 0, 0, 0.39)
}

function shell() {
  const s = new Shapes(),
    lit = new Shapes()
  s.add('box', '#f8ca86', 0, 9, -4.25, 48, 18, 0.5)
  for (let i = -15; i <= 15; i++)
    s.add('timber', [oak, '#a85932', '#a3633f'][Math.abs(i) % 3], i * 0.356, 0.736, -3.968, 0.35, 1.47, 0.108)
  for (const h of [0.11, 1.47, 3.51, 6.9, 10.1, 13.3, 16.5])
    s.add('timber', walnut, 0, h, -3.875, 11.12, 0.19, 0.209)
  for (const x of [-5.38, -2.73, 0.388, 1.826, 5.38]) s.add('box', walnut, x, 9, -3.882, 0.216, 18, 0.219)
  // A high line of little cloth flags appears above the doorways on taller screens.
  const swag = (v: number) => 4.69 + 0.83 * (v / 5.22) ** 2
  for (let j = 0; j < 18; j++) {
    const x = j * 0.58 - 5.22
    s.beam(cocoa, x, swag(x), -3.725, x + 0.58, swag(x + 0.58), -3.725, 0.031)
    s.add(
      'pine',
      [berry, green, '#eea437', cream][j % 4],
      x + 0.29,
      swag(x + 0.29) - 0.24,
      -3.725,
      0.24,
      0.49,
      0.045,
      PI,
    )
    lit.add('petal', '#fff6bc', x, swag(x) - 0.05, -3.67, 0.057, 0.076, 0.057)
  }
  // Carved gable and oak-leaf inlay above the festoon.
  for (const side of sides) {
    s.add('timber', walnut, side * 2.7, 7.9, -3.75, 5.9, 0.232, 0.2, 0, 0, -side * 0.4)
    for (let i = 0; i < 3; i++)
      s.add(
        'leaf',
        i === 1 ? maple : oak,
        side * (1.094 + i * 0.323),
        6.93 - 0.125 * i,
        -3.612,
        0.339,
        0.139,
        0.074,
        0,
        0,
        side * (i === 1 ? 0.44 : -0.44),
      )
  }
  s.add('post', cocoa, 0, 6.9, -3.762, 0.986, 0.207, 0.986, PI / 2)
  s.add('post', green, 0, 6.9, -3.63, 0.847, 0.138, 0.847, PI / 2)
  acorn(s, 0, 6.9, -3.5, 0.58)
  for (const side of sides) {
    s.add('box', cocoa, side * 14.83, 9, -4, 18.68, 18, 0.18)
    for (let i = 0; i < 8; i++) {
      const x = side * (6.26 + i * 1.415)
      s.add('box', '#4d251c', x, 8, -3.847, 1.37, 16, 0.093)
      s.add('box', '#341918', x, 0.132, -3.77, 1.42, 0.25, 0.14)
      s.add('box', '#4a2018', x, 0.015, 11.6, 0.053, 0.04, 32)
    }
    s.add('box', '#a75e39', side * 5.62, 0.64, 11.6, 0.56, 1.29, 32)
    for (const h of [0.09, 1.26]) s.add('box', walnut, side * 5.59, h, 11.6, 0.72, 0.15, 32)
    for (const z of [-3.68, -0.58, 3.12, 6.8, 10.4, 14.2]) {
      s.add('timber', walnut, side * 5.53, 1.62, z, 0.42, 3.24, 0.44)
      s.add('timber', maple, side * 5.53, 3.28, z, 0.55, 0.18, 0.54)
      if (z > 0 && z < 8) lantern(s, lit, side * 5.53, 3.36, z, 0.21)
    }
    for (const z of [1.5, 4.33, 8.27])
      plant(s, side * 4.84, 0, z, 0.486, z > 3 ? green : '#d16337', z === 1.5)
    for (const z of [5.83, 11.67]) lantern(s, lit, side * 3.23, 0, z, 0.32)
    plant(s, side * 3.47, 0, 8.71, 0.531, walnut, true)
    plant(s, side * 2.847, 0, 9.196, 0.379, '#db7745')
    for (const h of [4.4, 7.72, 10.64])
      s.add('timber', walnut, side * 4.05, h, -3.84, 3.78, 0.242, 0.205, 0, 0, -side * 0.68)
    // A pair of embroidered chevrons marks the way out.
    for (const z of [roomExit.z - 0.33, roomExit.z])
      s.add('box', cream, side * 0.21, 0.022, z, 0.52, 0.009, 0.105, 0, side * 0.51)
    // Entry runner is tucked under the medallion.
    for (const x of [1.06, 1.19]) s.add('box', cream, side * x, 0.013, 15.13, 0.039, 0.005, 24.6)
  }
  for (let z = 5.55; z < 27; z += 3.12) {
    for (const dx of sides)
      for (const dz of sides)
        s.add('box', '#e6b364', 0.231 * dx, 0.014, z + 0.231 * dz, 0.696, 0.004, 0.039, 0, (dx * dz * PI) / 4)
    s.add('petal', cream, 0, 0.021, z, 0.104, 0.003, 0.104)
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2
      s.add('leaf', '#efc171', 0.217 * cos(a), 0.021, z + 0.217 * sin(a), 0.123, 0.003, 0.064, 0, a)
    }
  }
  const root = s.build()
  root.add(lightFixtures(lit))
  return { root, ...floors(root) }
}

function stairs(s: Shapes) {
  const x = -4.1
  for (let i = 0; i < 9; i++) {
    const y = 0.224 * (i + 1),
      z = -0.57 - i * 0.397
    s.add('box', walnut, x, y / 2, z, 1.99, y, 0.4)
    s.add('timber', maple, x, y, z, 2.09, 0.074, 0.45)
    s.add('box', green, x, y - 0.075, z + 0.21, 1.26, 0.216, 0.044)
    s.add('box', '#46816b', x, y + 0.057, z, 1.26, 0.052, 0.429)
    for (const side of sides) {
      const u = x + side * 0.902
      s.add('post', walnut, u, y + 0.35, z, 0.06, 0.7, 0.06)
      s.add('post', oak, u, y + 0.12, z, 0.083, 0.18, 0.083)
      s.add('box', cream, x + side * 0.539, y + 0.087, z, 0.024, 0.009, 0.398)
      if (!i) s.add('fruit', gold, u, y + 0.763, z, 0.146, 0.149, 0.146)
    }
  }
  for (const side of sides) {
    const u = x + side * 0.902
    s.beam(cocoa, u, 0.899, -0.57, u, 2.69, -3.75, 0.099)
  }
  for (const [i, r] of [0.923, 0.765].entries()) {
    const z = -3.744 + 0.119 * i
    s.add('box', i ? green : cocoa, x, 2.665, z, 2 * r, 1.45, 0.17)
    s.add('post', i ? green : cocoa, x, 3.38, z, r, 0.17, r, PI / 2)
  }
  s.add('fruit', gold, x + 0.495, 2.88, -3.476, 0.088, 0.088, 0.088)
}

function keys(s: Shapes, lit: Shapes) {
  s.add('timber', cocoa, -1.153, 1.995, -3.664, 2.78, 2.014, 0.339)
  for (let i = 0; i < 10; i++) {
    const x = -2.188 + (i % 5) * 0.519,
      y = i < 5 ? 1.558 : 2.374
    s.add('timber', oak, x, y, -3.481, 0.475, 0.757, 0.128)
    s.add('timber', walnut, x, y, -3.411, 0.411, 0.666, 0.076)
    if (i === 3) continue
    s.add('petal', gold, x, y + 0.209, -3.306, 0.044, 0.042, 0.089)
    s.add('ring', gold, x, y + 0.122, -3.272, 0.109, 0.118, 0.114)
    s.add('stem', gold, x, y - 0.064, -3.261, 0.024, 0.276, 0.024)
    s.add('timber', gold, x + 0.036, y - 0.194, -3.255, 0.118, 0.061, 0.044)
    s.add(
      'timber',
      [berry, green, maple][i % 3],
      x - 0.082,
      y - 0.051,
      -3.242,
      0.135,
      0.225,
      0.049,
      0,
      0,
      -0.26,
    )
    s.add('petal', cream, x - 0.08, y - 0.058, -3.21, 0.032, 0.039, 0.023)
  }
  s.add('timber', oak, -1.153, 3.024, -3.636, 2.917, 0.145, 0.66)
  plant(s, -2.131, 3.097, -3.591, 0.217, green, true)
  for (let j = 0; j < 8; j++) {
    const h = 0.426 + 0.125 * sin(j * 1.5),
      x = -1.462 + j * 0.182
    s.add('timber', [berry, '#e69037', green, walnut][j % 4], x, 3.1 + h / 2, -3.63, 0.173, h, 0.348)
    s.add('box', cream, x, 3.199, -3.446, 0.164, 0.021, 0.016)
  }
  // Small mullioned window to the right of the brass keys.
  lit.add('post', '#93c8d9', 1.09, 2.425, -3.834, 0.584, 0.136, 0.584, PI / 2)
  s.add('ring', oak, 1.09, 2.425, -3.744, 0.713, 0.713, 0.656)
  s.add('timber', walnut, 1.09, 2.425, -3.694, 0.071, 1.201, 0.081)
  s.add('timber', walnut, 1.09, 2.425, -3.694, 1.201, 0.071, 0.081)
  s.add('timber', maple, 1.09, 1.713, -3.661, 1.4, 0.128, 0.45)
}

function reception(s: Shapes, lit: Shapes) {
  const x = -1.1
  s.add('timber', cocoa, x, 0.582, -1.71, 3.51, 1.16, 1.126)
  for (let i = -5; i <= 5; i++)
    s.add('timber', i % 2 ? '#a25934' : oak, x + 0.316 * i, 0.574, -1.135, 0.31, 0.97, 0.121)
  for (const h of [0.137, 1.061]) s.add('timber', walnut, x, h, -1.102, 3.77, 0.166, 0.19)
  for (const side of sides) s.add('timber', maple, x + side * 1.723, 0.599, -1.101, 0.15, 1.027, 0.195)
  s.add('timber', cream, x, 1.152, -1.719, 3.747, 0.082, 1.319)
  s.add('timber', '#ce8046', x, 1.248, -1.719, 3.856, 0.162, 1.413)
  s.add('post', green, x, 0.607, -1.037, 0.403, 0.142, 0.403, PI / 2)
  s.add('ring', gold, x, 0.607, -0.965, 0.443, 0.438, 0.245)
  acorn(s, x, 0.592, -0.944, 0.279)
  // Open guest register, ribbon, a brass bell and a vase of wildflowers.
  s.add('timber', green, x, 1.361, -1.671, 0.95, 0.064, 0.721, 0, -0.09)
  for (const side of sides) {
    const u = x + 0.215 * side
    s.add('timber', '#fff2d7', u, 1.428, -1.665, 0.423, 0.103, 0.642, 0, 0, 0.057 * side)
    for (let j = 0; j < 5; j++) s.add('box', '#b7754d', u, 1.485, -1.851 + j * 0.091, 0.272, 0.009, 0.014)
  }
  s.add('box', berry, x, 1.481, -1.612, 0.034, 0.022, 0.78)
  s.add('post', walnut, -0.213, 1.379, -1.432, 0.232, 0.091, 0.232)
  s.add('post', gold, -0.213, 1.423, -1.432, 0.213, 0.047, 0.213)
  s.add('fruit', '#ec9a2f', -0.213, 1.438, -1.432, 0.185, 0.186, 0.185)
  s.add('post', walnut, -0.213, 1.656, -1.432, 0.034, 0.103, 0.034)
  s.add('leaf', gold, -0.213, 1.706, -1.432, 0.084, 0.031, 0.084)
  plant(s, -2.597, 1.335, -1.701, 0.224, green, true)
  lantern(s, lit, 0.43, 1.333, -1.902, 0.217)
  // Acorn reading pendant over the register.
  s.add('post', walnut, -2.573, 10.318, -1.867, 0.028, 14, 0.028)
  s.add('fruit', oak, -2.573, 3.244, -1.867, 0.375, 0.224, 0.375)
  s.add('ring', gold, -2.573, 3.197, -1.867, 0.392, 0.392, 0.201, PI / 2)
  lit.add('fruit', '#ffea9c', -2.573, 3.084, -1.867, 0.309, 0.289, 0.309)
  plant(s, -2.886, 0, -0.817, 0.372, '#659886')
}

export function makeSuitcase() {
  const s = new Shapes()
  s.add('timber', '#a75128', 0, 0.308, -0.634, 0.745, 0.596, 0.399)
  for (const side of sides) {
    s.add('timber', walnut, side * 0.215, 0.313, -0.634, 0.093, 0.616, 0.414)
    s.add('timber', gold, side * 0.215, 0.379, -0.412, 0.094, 0.088, 0.041)
  }
  s.add('ring', cocoa, 0, 0.609, -0.632, 0.159, 0.112, 0.168)
  s.add('timber', cream, 0, 0.314, -0.421, 0.244, 0.183, 0.028, 0, 0, -0.113)
  s.add('pine', green, 0, 0.321, -0.404, 0.069, 0.137, 0.019)
  return s.build()
}

function hearth(s: Shapes, lit: Shapes) {
  const x = 3.08
  s.add('timber', '#cf7443', x, 1.231, -3.016, 2.582, 2.44, 1.434)
  s.add('timber', walnut, x, 0.104, -2.62, 2.997, 0.205, 2.269)
  s.add('box', '#421e1d', x, 0.623, -2.277, 1.676, 0.86, 0.172)
  s.add('post', '#421e1d', x, 1.012, -2.277, 0.841, 0.172, 0.841, PI / 2)
  for (const side of sides) {
    for (let i = 0; i < 7; i++) {
      s.add(
        'timber',
        i % 2 ? '#a84f35' : '#bd663b',
        x + side * 1.133,
        0.352 + i * 0.292,
        -2.276,
        0.406,
        0.283,
        0.218,
      )
      if (i < 3) s.add('timber', maple, x + side * 0.934, 0.352 + i * 0.292, -2.122, 0.307, 0.274, 0.247)
    }
  }
  for (let i = 0; i < 11; i++) {
    const a = (PI * (i + 0.5)) / 11
    s.add(
      'timber',
      i % 2 ? '#f9965e' : '#ec7d4c',
      x + 0.951 * cos(a),
      1.051 + 0.951 * sin(a),
      -2.121,
      0.321,
      0.251,
      0.251,
      0,
      0,
      a,
    )
  }
  s.add('timber', '#f1b174', x, 9.73, -3.109, 1.7, 14.82, 1.414)
  for (let i = 0; i < 9; i++)
    s.add(
      'timber',
      i % 2 ? '#de915c' : '#cb7850',
      x + 0.491 * sin(3.91 * i),
      3.62 + i * 0.487,
      -2.395,
      0.554,
      0.223,
      0.086,
    )
  s.add('timber', walnut, x, 2.313, -2.979, 2.962, 0.243, 2.014)
  s.add('timber', cocoa, x, 2.826, -2.327, 0.948, 0.821, 0.131)
  s.add('timber', green, x, 2.825, -2.252, 0.846, 0.718, 0.071)
  acorn(s, x, 2.806, -2.189, 0.268)
  plant(s, x - 0.962, 2.445, -2.477, 0.227, '#c95335')
  lantern(s, lit, x + 1.032, 2.441, -2.472, 0.217)
  for (const side of sides)
    s.add(
      'stem',
      '#803c26',
      x,
      0.385,
      -1.696 + side * 0.067,
      0.135,
      1.336,
      0.131,
      0,
      0,
      PI / 2 + side * 0.146,
    )
  plant(s, 4.727, 0, -1.177, 0.453, '#d85536', true)
}

export function fireplace(x = 3.08) {
  const fire = new T.Group()
  const shape = new T.SphereGeometry(1, 12, 9)
  const positions = shape.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const h = positions.getY(i)
    positions.setX(i, positions.getX(i) * (1 - 0.55 * h) + 0.21 * h * h)
  }
  const colors = ['#ff7628', '#ffac18', '#fff087'].map((color) => new T.Color(color))
  const flames = new T.InstancedMesh(shape, new T.MeshBasicMaterial(), 9)
  const flame = new T.Object3D()
  for (let i = 0; i < flames.count; i++) flames.setColorAt(i, colors[Math.floor(i / 4)])
  fire.add(flames)
  const glow = painted(128, 128, (g) => {
    const gradient = g.createRadialGradient(64, 64, 1, 64, 64, 63)
    gradient.addColorStop(0, '#ff6c20ce')
    gradient.addColorStop(0.42, '#ff65195c')
    gradient.addColorStop(1, '#ff662000')
    g.fillStyle = gradient
    g.fillRect(0, 0, 128, 128)
  })
  const flare = new T.Sprite(
    new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  )
  flare.position.set(x, 0.97, -1.523)
  flare.scale.set(3.55, 3.09, 1)
  fire.add(flare)
  function update(t: number) {
    for (let i = 0; i < flames.count; i++) {
      const k = Math.floor(i / 4)
      const h = 0.425 - 0.095 * k + 0.094 * sin(6 * t + i * 1.92) + 0.05 * sin(11 * t + i * 0.72)
      flame.position.set(
        x + (i === 8 ? 0.053 : ((i % 4) - 1.5) * (0.316 - k * 0.083)),
        0.428 + h * 0.616,
        -1.999 + 0.128 * k,
      )
      flame.rotation.z = sin(t * 4.3 + i * 1.1) * 0.23
      flame.scale.set(0.184 - k * 0.034, h, 0.116 - k * 0.012)
      flame.updateMatrix()
      flames.setMatrixAt(i, flame.matrix)
    }
    flames.instanceMatrix.needsUpdate = true
    flare.material.opacity = 0.9 + 0.091 * sin(t * 5.5)
  }
  update(0)
  return { fire, update }
}

export function makeInterior() {
  const { root, rug, runner } = shell()
  const fixtures = new Shapes(),
    lit = new Shapes()
  stairs(fixtures)
  keys(fixtures, lit)
  reception(fixtures, lit)
  hearth(fixtures, lit)
  const lobby = fixtures.build()
  const { fire, update } = fireplace()
  const suitcase = makeSuitcase()
  suitcase.position.x = 2.087
  lobby.add(fire, lightFixtures(lit), suitcase)
  root.add(lobby)
  return {
    root,
    suitcase,
    set(id: string) {
      lobby.visible = id === 'lobby'
      const [medallion, trim] = textiles[id] ?? textiles.lobby
      rug.material.color.set(medallion)
      runner.material.color.set(trim)
    },
    update(seconds: number) {
      if (lobby.visible) update(seconds)
    },
  }
}
