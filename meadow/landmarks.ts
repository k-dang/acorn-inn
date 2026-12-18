import * as T from 'three'
import { ambient } from './landmark-ao'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { PI, cos, sin, max, min, sqrt } = Math
const turn = 2 * PI
const wood = 0xba703e,
  honey = 0xe3a464,
  cocoa = 0x704127
const gold = 0xffbf42,
  ivory = 0xffefcc
const greens = [0x77a635, 0xaac938, 0x96bc36, 0x629532]
const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.64 })
const bead = new T.SphereGeometry(1, 10, 7)
const bigBead = new T.SphereGeometry(1, 20, 14)

function part(parent: T.Group, geometry: T.BufferGeometry, color: number, x: number, y: number, z: number) {
  const mesh = new T.Mesh(geometry, finish)
  mesh.position.set(x, y, z)
  mesh.userData.paint = new T.Color(color)
  parent.add(mesh)
  return mesh
}

function frame(parent: T.Group, x: number, y: number, z: number) {
  const group = new T.Group()
  group.position.set(x, y, z)
  parent.add(group)
  return group
}

function box(
  parent: T.Group,
  color: number,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  bevel = 0.035,
) {
  return part(parent, new RoundedBoxGeometry(width, height, depth, 1, bevel), color, x, y, z)
}

function oval(
  parent: T.Group,
  color: number,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
) {
  const mesh = part(parent, max(rx, ry, rz) > 0.34 ? bigBead : bead, color, x, y, z)
  mesh.scale.set(rx, ry, rz)
  return mesh
}

function line(parent: T.Group, color: number, radius: number, ...points: [number, number, number][]) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  return part(parent, new T.TubeGeometry(curve, (points.length - 1) * 4, radius, 6, false), color, 0, 0, 0)
}

function arch(
  parent: T.Group,
  color: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  bevel: number,
) {
  const r = width / 2 - bevel,
    h = height - r - bevel
  const profile = new T.Shape()
  profile.moveTo(-r, bevel)
  profile.lineTo(-r, h)
  profile.absarc(0, h, r, PI, 0, true)
  profile.lineTo(r, bevel)
  profile.closePath()
  const shape = new T.ExtrudeGeometry(profile, {
    depth: depth - 2 * bevel,
    bevelSegments: 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 9,
  })
  return part(parent, shape, color, 0, y, z + bevel)
}

// Keep a single GPU mesh per moving assembly. The tiny fittings share one paint finish.
function weld(parts: T.Group, name: string) {
  parts.updateMatrixWorld()
  const pieces: T.Mesh[] = []
  let count = 0,
    indices = 0
  parts.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    count += obj.geometry.attributes.position.count
    indices += obj.geometry.index?.count ?? obj.geometry.attributes.position.count
    pieces.push(obj)
  })
  const points = new Float32Array(count * 3),
    normals = new Float32Array(count * 3)
  const colors = new Uint8Array(count * 3)
  const faces = count > 65535 ? new Uint32Array(indices) : new Uint16Array(indices)
  const p = new T.Vector3(),
    normal = new T.Matrix3()
  let start = 0,
    index = 0
  for (const piece of pieces) {
    const position = piece.geometry.getAttribute('position'),
      n = piece.geometry.getAttribute('normal')
    const occlusion = piece.geometry.getAttribute('occlusion')
    const shade: T.Color = piece.userData.paint
    normal.getNormalMatrix(piece.matrixWorld)
    for (let i = 0; i < position.count; i++) {
      const at = (start + i) * 3
      p.fromBufferAttribute(position, i).applyMatrix4(piece.matrixWorld).toArray(points, at)
      p.fromBufferAttribute(n, i).applyNormalMatrix(normal).toArray(normals, at)
      const value = (occlusion ? occlusion.getX(i) : 1) * 255
      colors[at] = Math.round(shade.r * value)
      colors[at + 1] = Math.round(shade.g * value)
      colors[at + 2] = Math.round(shade.b * value)
    }
    const src = piece.geometry.index
    if (src) {
      for (let i = 0; i < src.count; ++i) faces[index++] = start + src.getX(i)
    } else {
      for (let i = 0; i < position.count; ++i) faces[index++] = start + i
    }
    start += position.count
  }
  // The offline bake covers contact shadows between the fittings and their backing.
  const ao = atob(ambient[name] ?? '')
  if (ao.length === count) {
    for (let i = 0; i < count; i++) {
      const light = 0.17 + (0.83 * ao.charCodeAt(i)) / 255
      for (let j = 3 * i; j < 3 * i + 3; ++j) colors[j] = Math.round(colors[j]! * light)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.BufferAttribute(points, 3))
  shape.setAttribute('normal', new T.BufferAttribute(normals, 3))
  shape.setAttribute('color', new T.BufferAttribute(colors, 3, true))
  shape.setIndex(new T.BufferAttribute(faces, 1))
  const mesh = new T.Mesh(shape, finish)
  mesh.name = name
  mesh.castShadow = mesh.receiveShadow = true
  parts.clear()
  parts.add(mesh)
  return parts
}

function paw(parent: T.Group, x: number, y: number, z: number, size: number, paint = ivory) {
  const pad = frame(parent, x, y, z)
  pad.scale.setScalar(size)
  oval(pad, paint, 0, -0.115, 0, 0.3, 0.245, 0.093)
  for (const side of [-1, 1]) {
    oval(pad, paint, side * 0.166, -0.233, 0, 0.172, 0.154, 0.09)
    oval(pad, paint, side * 0.144, 0.271, 0, 0.113, 0.14, 0.08).rotation.z = -0.2 * side
    oval(pad, paint, side * 0.385, 0.098, 0, 0.093, 0.122, 0.074).rotation.z = -0.53 * side
  }
}

function daisy(parent: T.Group, x: number, y: number, z: number, size: number) {
  const blossom = frame(parent, x, y, z)
  blossom.scale.setScalar(size)
  blossom.rotation.x = -0.43
  for (let i = 0; i < 5; i++) {
    const a = (i * turn) / 5
    oval(blossom, 0xfffcf0, sin(a) * 0.53, cos(a) * 0.53, 0, 0.37, 0.5, 0.28).rotation.z = -a
  }
  oval(blossom, gold, 0, 0, 0.13, 0.37, 0.37, 0.31)
}

// A curved petal is a doubly tapered shell following a ring of the roof.
// Round the section in each direction and darken the root inside the overlap.
function shingle(n: number, inner: number, outer: number, high: number, low: number, curl: number) {
  const around = 24,
    along = 18
  const positions: number[] = [],
    faces: number[] = [],
    shadows: number[] = []
  for (let i = 0; i <= along; i++) {
    const t = 0.5 - 0.5 * cos((PI * i) / along)
    const r = inner + (outer - inner) * t
    const taper = max(0, sin((PI * i) / along))
    for (let j = 0; j < around; j++) {
      const a = (j * turn) / around
      const angle = (cos(a) * taper ** 0.65 * 1.16 * PI) / n
      const h = high + (low - high) * t + curl * sin(PI * t) + 0.17 * taper ** 0.71 * sin(a)
      positions.push(r * sin(angle), h, r * cos(angle))
      shadows.push(0.52 + 0.48 * T.MathUtils.smoothstep(t, 0.1, 0.78))
      if (i === along) continue
      const here = i * around + j,
        next = i * around + ((j + 1) % around)
      faces.push(here, next, here + around, next, next + around, here + around)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('occlusion', new T.Float32BufferAttribute(shadows, 1))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  return shape
}

function roof(inn: T.Group) {
  const profile = [
    [0, 3.58],
    [2.58, 3.58],
    [2.8, 3.61],
    [2.73, 3.79],
    [2.42, 4.02],
    [1.7, 4.46],
    [1.26, 4.72],
    [0.38, 4.97],
    [0, 4.97],
  ]
  part(
    inn,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      48,
    ),
    0x9e3325,
    0,
    0,
    0,
  )
  function ring(n: number, tile: T.BufferGeometry, paints: number[], offset: number) {
    for (let i = 0; i < n; i++) {
      const leaf = part(inn, tile, paints[i % paints.length]!, 0, 0.019 * cos(i * 33), 0)
      leaf.rotation.y = (turn * (i + offset)) / n
    }
  }
  ring(15, shingle(15, 1.15, 3.06, 4.62, 3.51, 0.212), [0xe95344, 0xe75442, 0xf56a51, 0xe84d49], 0.2)
  ring(11, shingle(11, 0.25, 2.23, 5.065, 4.432, 0.179), [0xff6852, 0xf55842, 0xfb644e, 0xed4542], 0.7)
  ring(7, shingle(7, 0.04, 1.04, 5.31, 5.132, 0.135), greens, 0.16)
  line(inn, 0x75a032, 0.138, [0, 5.14, 0], [-0.06, 5.574, 0], [-0.02, 5.739, 0.04])
  oval(inn, 0x9fbf43, -0.02, 5.739, 0.04, 0.14, 0.11, 0.14)
  oval(inn, 0xa9c63a, 0.22, 5.678, -0.02, 0.36, 0.15, 0.19).rotation.z = 0.34

  const stack = frame(inn, 1.56, 3.45, -0.59)
  stack.rotation.y = -0.23
  box(stack, 0xc97948, 0, 0.96, 0, 0.67, 1.96, 0.67)
  for (let i = 0; i < 5; i++) {
    const row = frame(stack, 0, 0.83 + i * 0.25, 0)
    row.rotation.y = (i * PI) / 2
    for (const side of [-1, 1]) box(row, i % 2 ? 0xe99360 : 0xffb37e, 0, 0, 0.19 * side, 0.75, 0.244, 0.372)
  }
  for (const side of [-1, 1]) {
    box(stack, 0xffd89d, 0, 2.05, side * 0.395, 0.985, 0.304, 0.205)
    box(stack, 0xffd89d, side * 0.395, 2.05, 0, 0.205, 0.304, 0.625)
  }
  box(stack, 0x613826, 0, 2.073, 0, 0.61, 0.01, 0.61)
}

function porch(inn: T.Group) {
  const entrance = frame(inn, 0.485, 0, 2.24)
  entrance.rotation.y = 0.18
  arch(entrance, 0xd19055, 0.27, -0.238, 1.925, 2.747, 0.335, 0.065)
  arch(entrance, 0xffeab4, 0.285, -0.108, 1.858, 2.692, 0.238, 0.061)
  arch(entrance, 0x355338, 0.32, 0.106, 1.65, 2.51, 0.077, 0.032)
  arch(entrance, 0x66a664, 0.36, 0.146, 1.567, 2.407, 0.067, 0.03)
  for (let i = -2; i <= 2; i++) {
    const x = 0.313 * i,
      h = 1.61 + sqrt(0.781 ** 2 - x ** 2)
    const plank = box(entrance, i % 2 ? 0x71b36e : 0x78b96f, x, 0.36 + h * 0.5, 0.212, 0.309, h, 0.044, 0.022)
    const p = plank.geometry.getAttribute('position')
    for (let j = 0; j < p.count; j++) {
      if (p.getY(j) > 0) p.setY(j, p.getY(j) + 1.61 + sqrt(max(0, 0.781 ** 2 - (x + p.getX(j)) ** 2)) - h)
    }
  }
  paw(entrance, 0, 1.943, 0.257, 0.73, 0xffdf8d)
  oval(entrance, cocoa, 0.543, 1.205, 0.26, 0.115, 0.148, 0.056)
  oval(entrance, gold, 0.543, 1.224, 0.327, 0.096, 0.096, 0.108)
  for (const y of [0.68, 1.78]) {
    box(entrance, 0x98643c, -0.666, y, 0.244, 0.193, 0.091, 0.05)
    oval(entrance, gold, -0.615, y, 0.276, 0.027, 0.027, 0.02)
  }

  const steps = frame(inn, 0.48, 0, 2.01)
  steps.rotation.y = 0.178
  for (let i = 0; i < 2; ++i) {
    const r = 1.22 - 0.154 * i,
      zScale = 1.104 - i * 0.26
    const profile = [
      [0, -0.104],
      [r - 0.04, -0.104],
      [r, -0.07],
      [r, 0.057],
      [r - 0.015, 0.086],
      [r - 0.05, 0.104],
      [0, 0.104],
    ]
    const slab = part(
      steps,
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        32,
      ),
      i ? 0xffe2b1 : 0xe4c196,
      0,
      i * 0.206 + 0.096,
      0,
    )
    slab.scale.z = zScale / r
  }

  const window = frame(inn, -1.566, 0.756, 1.824)
  window.rotation.y = -0.581
  arch(window, 0xb27241, 0, -0.18, 1.46, 1.838, 0.31, 0.057)
  arch(window, 0xffcd85, 0.03, -0.038, 1.42, 1.796, 0.257, 0.065)
  arch(window, 0x3a7265, 0.117, 0.193, 1.154, 1.56, 0.068, 0.029)
  box(window, honey, 0, 0.9, 0.264, 0.126, 1.625, 0.119)
  box(window, honey, 0, 0.949, 0.27, 1.285, 0.119, 0.133)
  for (const x of [-0.385, 0.193]) {
    box(window, 0xa6dfbd, x, 1.26, 0.264, 0.044, 0.25, 0.011).rotation.z = -0.51
    box(window, 0xa6dfbd, x + 0.095, 1.187, 0.264, 0.033, 0.148, 0.011).rotation.z = -0.51
  }
  box(window, wood, 0, 0.028, 0.287, 1.47, 0.392, 0.458, 0.069)
  box(window, honey, 0, 0.215, 0.284, 1.551, 0.116, 0.531, 0.051)
  for (let i = 0; i < 8; i++) {
    const x = -0.715 + i * 0.203
    oval(window, greens[i % 4]!, x, 0.32 + sin(i * 2) * 0.094, 0.424, 0.197, 0.166, 0.197)
    if (i % 2) daisy(window, x - 0.082, 0.409 + cos(i * 2) * 0.064, 0.568, 0.155)
  }
}

function eaves(inn: T.Group) {
  for (const [offset, length] of [
    [-1.27, 10],
    [-0.84, 5],
    [-0.293, 8],
    [0.682, 8],
    [1.182, 10],
    [1.62, 6],
  ] as const) {
    for (let i = 0; i < length; i++) {
      const a = offset + 0.072 * sin(i * 0.88)
      const sprig = frame(inn, 2.64 * sin(a), 3.49 - i * 0.131, 2.358 * cos(a))
      sprig.rotation.y = a
      const side = i % 2 ? 1 : -1
      oval(sprig, greens[i % 4]!, side * 0.101, 0, 0, 0.145, 0.251, 0.151).rotation.z = side * 0.86
      if (i === 6) daisy(sprig, -side * 0.011, 0, 0.117, 0.142)
    }
  }
  const sign = frame(inn, 2.097, 2.806, 1.337)
  sign.rotation.y = 0.31
  box(sign, cocoa, 0, 0.047, 0, 0.17, 0.184, 0.99)
  box(sign, wood, 0, 0.067, 0.417, 1.06, 0.142, 0.153)
  for (const side of [-1, 1]) {
    box(sign, cocoa, side * 0.34, -0.073, 0.417, 0.054, 0.328, 0.05)
    oval(sign, gold, side * 0.34, 0.08, 0.495, 0.041, 0.041, 0.028)
  }
  box(sign, 0x884927, 0, -0.497, 0.423, 1.182, 0.723, 0.176, 0.084)
  box(sign, 0xc67a3a, 0, -0.497, 0.512, 1.082, 0.603, 0.077)
  oval(sign, 0xffdf94, 0, -0.52, 0.551, 0.185, 0.21, 0.047)
  oval(sign, cocoa, 0, -0.425, 0.566, 0.233, 0.117, 0.061)
  oval(sign, greens[1]!, 0.14, -0.298, 0.58, 0.124, 0.062, 0.027).rotation.z = 0.33
  for (const side of [-1, 1]) oval(sign, 0xffd582, side * 0.382, -0.497, 0.569, 0.041, 0.041, 0.031)
}

export function makeInn(): T.Group {
  const inn = new T.Group()
  const wall = part(inn, new T.CylinderGeometry(2.558, 2.615, 3.43, 110, 17), 0xffe4ad, 0, 1.979, 0)
  wall.scale.z = 0.882
  for (let i = 0; i < 23; i++) {
    const a = (i * turn) / 23
    const block = box(
      inn,
      [0xc59a70, 0xd6b38c, 0xc4a081, 0xe0b78a][i % 4]!,
      2.46 * sin(a),
      0.228,
      2.19 * cos(a),
      0.73 - 0.074 * sin(a) ** 2,
      0.485,
      0.391,
      0.055,
    )
    block.rotation.y = a
  }
  porch(inn)
  roof(inn)
  eaves(inn)
  return weld(inn, 'inn')
}

export function makeMailbox(): T.Group {
  const post = new T.Group()
  box(post, wood, 0, 0.437, -0.053, 0.212, 0.884, 0.246)
  box(post, 0x9a5d2c, 0, 0.082, -0.053, 0.324, 0.164, 0.356)
  box(post, honey, 0, 0.715, -0.015, 0.69, 0.123, 0.886)
  arch(post, 0xeb4934, 0.766, -0.462, 0.713, 0.622, 0.926, 0.045)
  arch(post, 0xff9062, 0.77, 0.397, 0.716, 0.623, 0.13, 0.037)
  arch(post, 0xb73527, 0.79, 0.496, 0.666, 0.572, 0.055, 0.02)
  arch(post, 0xec5038, 0.796, 0.532, 0.621, 0.523, 0.052, 0.023)
  box(post, 0x7d3526, 0, 1.209, 0.588, 0.327, 0.047, 0.022)
  paw(post, 0, 0.998, 0.588, 0.326)
  box(post, 0xfdd378, 0.371, 1.179, 0.036, 0.064, 0.443, 0.069)
  box(post, 0xfca131, 0.457, 1.36, 0.034, 0.236, 0.143, 0.075)
  oval(post, 0xffcd65, 0.384, 0.981, 0.041, 0.054, 0.089, 0.089)
  return weld(post, 'post')
}

function stall() {
  const structure = new T.Group()
  // Counter, low pine panelling, square posts and braces.
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.36
    box(structure, [0xc98549, 0xeeb46e, 0xd99d61][i % 3]!, x, 0.543, 1.115, 0.358, 1.014, 0.164)
    box(structure, i % 2 ? 0xc07b46 : 0xd99258, x, 0.659, -1.07, 0.354, 1.243, 0.153)
  }
  for (const side of [-1, 1]) {
    for (const z of [-1, 1]) {
      box(structure, wood, side * 1.913, 1.613, z * 1.036, 0.184, 3.226, 0.184)
      box(structure, honey, side * 1.913, 0.184, z * 1.036, 0.272, 0.343, 0.272)
      box(structure, honey, side * 1.913, 3.109, z * 1.036, 0.264, 0.165, 0.258)
      box(structure, honey, side * 1.684, 2.986, z * 1.036, 0.147, 0.731, 0.126).rotation.z = 0.814 * side
    }
    for (const y of [0.186, 0.975, 1.573, 3.179]) {
      box(structure, y > 1 ? honey : wood, side * 1.92, y, 0, 0.183, 0.172, 2.2)
    }
    for (const y of [0.392, 0.722]) box(structure, 0xd59356, side * 1.92, y, 0, 0.13, 0.324, 1.942)
    for (const z of [-1, 1])
      box(structure, honey, side * 1.91, 3.416, z * 0.516, 0.167, 0.164, 1.258).rotation.x = z * 0.435
    for (const y of [0.224, 0.837]) {
      oval(structure, cocoa, side * 1.9, y, 1.216, 0.055, 0.055, 0.022)
    }
  }
  box(structure, wood, 0, 0.142, 1.182, 4.076, 0.168, 0.135)
  box(structure, 0xf4bd73, 0, 1.044, 0.963, 4.22, 0.173, 1.017, 0.068)
  box(structure, 0xeead65, 0, 1.299, -1.049, 4.166, 0.151, 0.28)
  box(structure, wood, 0, 3.732, 0, 4.163, 0.138, 0.159)
  box(structure, cocoa, 0, 3.217, 0.982, 4.123, 0.166, 0.147)
  // Little green enamel sign on the outside of the counter.
  const sign = frame(structure, 0.588, 0.58, 1.243)
  box(sign, cocoa, 0, 0, 0, 1.027, 0.665, 0.117, 0.057)
  box(sign, 0x4f8168, 0, 0, 0.058, 0.922, 0.574, 0.077)
  paw(sign, 0, 0, 0.099, 0.537)
  for (const side of [-1, 1]) oval(sign, gold, side * 0.373, 0.017, 0.104, 0.029, 0.029, 0.028)
  // Copper lamp, suspended from a bracket on the outer post.
  box(structure, wood, 2.164, 2.98, 1.023, 0.695, 0.159, 0.141)
  box(structure, cocoa, 2.381, 2.78, 1.023, 0.057, 0.416, 0.053)
  box(structure, 0xffdf73, 2.381, 2.413, 1.023, 0.317, 0.396, 0.293)
  for (const side of [-1, 1]) {
    box(structure, cocoa, 2.381, 2.413 + side * 0.192, 1.023, 0.41, 0.071, 0.394)
    for (const z of [-1, 1])
      box(structure, cocoa, 2.381 + side * 0.148, 2.413, 1.023 + z * 0.139, 0.047, 0.397, 0.047)
  }
  part(structure, new T.CylinderGeometry(0.081, 0.285, 0.175, 4), cocoa, 2.381, 2.731, 1.023).rotation.y =
    PI / 4
  return weld(structure, 'structure')
}

function canopy() {
  const roof = new T.Group(),
    roll = new T.Group(),
    trim = new T.Group()
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.514
    const fabric = i % 2 ? 0xffecce : 0xf46157
    box(roof, fabric, x, 3.552, -0.629, 0.518, 0.115, 1.496).rotation.x = -0.435
    box(roll, fabric, x, 3.552, 0.637, 0.518, 0.115, 1.496).rotation.x = 0.435
    const flap = frame(trim, x, 3.291, -0.044)
    flap.rotation.z = PI
    arch(flap, fabric, 0, 0, 0.515, 0.384, 0.109, 0.03)
  }
  return { roof: weld(roof, 'roof'), roll: weld(roll, 'roll'), trim: weld(trim, 'trim') }
}

function blinds() {
  const gate = new T.Group()
  for (let i = 0; i < 7; i++)
    box(gate, i % 2 ? 0x9ac486 : 0x8cb583, 0, -i * 0.298 - 0.146, 0, 3.67, 0.291, 0.159)
  for (const side of [-1, 1]) box(gate, 0x62916e, side * 1.756, -1.017, 0.037, 0.136, 2.162, 0.155)
  box(gate, 0x48755e, 0, -2.029, 0.063, 3.682, 0.144, 0.21)
  // Hanging plaque with a baked loaf and three score marks.
  const plaque = frame(gate, 0, -1.053, 0.145)
  plaque.rotation.z = -0.073
  for (const side of [-1, 1]) {
    box(plaque, 0x734528, 0.361 * side, 0.472, 0, 0.062, 0.947, 0.046).rotation.z = side * 0.636
  }
  oval(plaque, gold, 0, 0.911, 0, 0.068, 0.068, 0.06)
  box(plaque, 0x89502e, 0, -0.018, 0.021, 1.825, 0.835, 0.153, 0.073)
  box(plaque, 0xc87a41, 0, -0.018, 0.095, 1.694, 0.713, 0.094)
  oval(plaque, 0xffca73, 0, -0.035, 0.153, 0.546, 0.239, 0.1).rotation.z = 0.084
  for (let i = -1; i <= 1; i++)
    oval(plaque, 0xbc703a, i * 0.212, 0.031 + i * 0.019, 0.242, 0.036, 0.114, 0.026).rotation.z = -0.448
  return weld(gate, 'gate')
}

function strawberry(parent: T.Group, x: number, y: number, z: number, size: number) {
  const berry = frame(parent, x, y, z)
  berry.scale.setScalar(size)
  berry.rotation.z = sin(x * 28) * 0.39
  oval(berry, 0xf43c29, 0, 0, 0, 0.897, 1.09, 0.897)
  for (let i = 0; i < 4; ++i) {
    const a = (PI * i) / 2
    oval(berry, 0x8abb41, 0.342 * sin(a), 0.939, 0.342 * cos(a), 0.404, 0.202, 0.398)
  }
  for (const dx of [-0.45, 0, 0.45])
    oval(berry, 0xffdf90, dx, dx ? 0.195 : -0.27, dx ? 0.777 : 0.86, 0.052, 0.111, 0.04)
}

function pastries() {
  const tray = new T.Group()
  const crate = frame(tray, -1.35, 0.024, 0.923)
  crate.rotation.y = 0.16
  box(crate, wood, 0, 0.16, 0, 0.818, 0.341, 0.815)
  for (const y of [0.04, 0.26]) box(crate, honey, 0, y, 0.372, 0.827, 0.152, 0.13)
  for (const x of [-0.35, 0.35]) box(crate, 0xefbd78, x, 0.168, 0.433, 0.112, 0.421, 0.081)
  for (let i = -1; i <= 1; i++) {
    strawberry(crate, i * 0.248, 0.358, 0.188, 0.146)
    strawberry(crate, i * 0.248, 0.384, -0.104, 0.148)
  }
  strawberry(crate, -0.11, 0.528, 0.044, 0.154)
  strawberry(crate, 0.139, 0.541, 0.02, 0.148)
  box(tray, 0xffdea0, -0.474, 0.037, 1.108, 0.987, 0.062, 0.671)
  const bun = (x: number, z: number, shade: number) => {
    oval(tray, shade, x, 0.18, z, 0.209, 0.161, 0.159)
    for (const side of [-1, 1])
      oval(tray, 0xffda88, x + side * 0.068, 0.305, z + 0.061, 0.024, 0.041, 0.087).rotation.z = -0.092
  }
  bun(-0.718, 1.22, 0xf6a449)
  bun(-0.292, 1.22, 0xe58834)
  bun(-0.497, 0.96, 0xf9b756)
  for (const x of [1.255, 1.61]) {
    oval(tray, 0xc8482b, x, 0.162, 0.927, 0.163, 0.196, 0.167)
    box(tray, 0xffe7ae, x, 0.172, 1.08, 0.178, 0.145, 0.042)
    oval(tray, x < 1.3 ? 0xea635b : 0xffdfa5, x, 0.36, 0.927, 0.188, 0.083, 0.187)
  }
  return weld(tray, 'tray')
}

function makeBaker() {
  const baker = new T.Group()
  const fur = 0xf19a45,
    stripe = 0xac5227,
    milk = 0xffebbf,
    ink = 0x593522
  const apron = frame(baker, 0, 0, 0)
  oval(apron, fur, 0, 1.261, 0.548, 0.446, 0.544, 0.409)
  oval(apron, 0x558661, 0, 1.259, 0.761, 0.424, 0.446, 0.272)
  line(
    apron,
    fur,
    0.092,
    [0.314, 1.196, 0.415],
    [0.705, 1.231, 0.352],
    [0.946, 1.445, 0.329],
    [0.9, 1.742, 0.355],
  )
  oval(apron, milk, 0.9, 1.743, 0.352, 0.096, 0.117, 0.097)
  for (const side of [-1, 1]) {
    oval(apron, gold, side * 0.169, 1.423, 0.992, 0.046, 0.046, 0.023)
    oval(apron, fur, side * 0.321, 1.334, 0.881, 0.119, 0.133, 0.25).rotation.x = 0.52
  }
  weld(apron, 'apron')
  const face = new T.Group()
  oval(face, fur, 0, 0, 0, 0.626, 0.509, 0.477)
  oval(face, milk, 0, -0.152, 0.172, 0.596, 0.339, 0.346)
  for (const side of [-1, 1]) {
    const ear = frame(face, side * 0.428, 0.331, 0.021)
    ear.rotation.z = -0.427 * side
    oval(ear, fur, 0, 0, 0, 0.177, 0.287, 0.155)
    oval(ear, 0xf3907b, 0, 0.035, 0.084, 0.101, 0.191, 0.08)
    oval(face, 0xffaf91, side * 0.39, -0.104, 0.437, 0.109, 0.056, 0.018)
    for (let j = 0; j < 2; j++)
      oval(face, stripe, side * 0.507, 0.063 + j * 0.119, 0.215, 0.137, 0.034, 0.058).rotation.z =
        side * 0.218
    line(
      face,
      ink,
      0.023,
      [0.126 * side, 0.023, 0.48],
      [0.226 * side, 0.107, 0.439],
      [0.342 * side, 0.049, 0.394],
    )
    line(face, ink, 0.014, [0, -0.103, 0.52], [0.082 * side, -0.155, 0.521], [0.153 * side, -0.116, 0.5])
    for (let j = 0; j < 2; j++)
      line(
        face,
        cocoa,
        0.01,
        [side * 0.431, -0.149 - j * 0.059, 0.39],
        [side * 0.67, -0.123 - j * 0.113, 0.311],
      )
  }
  oval(face, stripe, 0, 0.32, 0.356, 0.044, 0.124, 0.045).rotation.x = -0.727
  for (const side of [-1, 1])
    oval(face, stripe, side * 0.148, 0.318, 0.341, 0.039, 0.101, 0.046).rotation.x = -0.751
  oval(face, 0xae5434, 0, -0.072, 0.515, 0.054, 0.04, 0.027)
  weld(face, 'face')
  const paws = [-1, 1].map((side) => {
    const wrist = new T.Group()
    oval(wrist, milk, 0, 0, 0, 0.125, 0.106, 0.142)
    for (const x of [-0.037, 0.037]) oval(wrist, 0xd39c69, x, -0.014, 0.136, 0.007, 0.044, 0.009)
    weld(wrist, side > 0 ? 'pawR' : 'pawL')
    wrist.position.set(side * 0.326, 1.226, 1.083)
    baker.add(wrist)
    return wrist
  })
  baker.add(face)
  face.position.set(0, 1.946, 0.917)
  baker.position.x = 0.584
  return { baker, face, paws }
}

export function makeBakery() {
  const root = new T.Group()
  const { roof, roll, trim } = canopy()
  const { baker, face, paws } = makeBaker()
  const shutter = blinds(),
    goods = pastries()
  root.add(stall(), roof, roll, trim, shutter, goods, baker)
  shutter.position.set(0, 3.213, 0.945)

  let target: boolean | undefined,
    reveal = 0,
    previous = 0
  function update(seconds: number): boolean {
    const dt = min(0.1, max(0, seconds - previous))
    previous = seconds
    const before = reveal
    reveal = T.MathUtils.clamp(reveal + ((target ? 1 : -1) * dt) / 1.12, 0, 1)
    const progress = T.MathUtils.smoothstep(reveal, 0, 1)
    roll.scale.z = 0.871 + 0.188 * progress
    trim.scale.y = 0.503 + 0.497 * progress
    trim.position.y = 3.276 * (1 - trim.scale.y)
    trim.position.z = 1.326 * roll.scale.z
    shutter.scale.y = max(0.001, 1 - T.MathUtils.smoothstep(reveal, 0, 0.66))
    shutter.visible = reveal < 0.66
    goods.scale.y = max(0.001, T.MathUtils.smoothstep(reveal, 0.35, 0.81))
    goods.position.y = 1.131
    goods.visible = reveal > 0.35
    baker.visible = reveal > 0.48
    const greet = T.MathUtils.smoothstep(reveal, 0.48, 1)
    baker.scale.y = max(0.001, greet)
    baker.position.y = 0.524 * (1 - greet)
    if (baker.visible) {
      face.rotation.set(
        -0.367 + 0.053 * sin(seconds * 1.9),
        0.105 * sin(seconds * 1.16),
        0.046 * sin(seconds * 1.85),
      )
      face.position.y = 1.946 + 0.016 * sin(seconds * 3.8)
      const wave = max(0, sin(seconds * 1.03)) ** 6
      paws[0]!.position.y = 1.226 + wave * (0.089 + 0.081 * sin(seconds * 23))
    }
    return reveal !== before && (reveal === 1 || reveal === 0)
  }
  function setOpen(open: boolean) {
    if (target === undefined) reveal = open ? 1 : 0
    target = open
    update(previous)
  }
  update(0)
  return { root, setOpen, update }
}
