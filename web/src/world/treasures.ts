import * as T from 'three'
import type { Find } from '../game/album'
import { orchard, distance, ground, point, stops, type Point } from './layout'
import { mushroom } from './garden'
import { Shapes } from './shapes'

// Each approach is on walkable ground. The shell and bottle sit just beyond
// the waterline so they can still be reached without walking into the sea.
export const approaches: Record<Find, Point> = {
  apple: orchard[0].at,
  mushroom: point(-6.76, 8.45),
  butterfly: point(-6.88, 1.42),
  fish: stops.dock,
  shell: point(-0.75, 11.37),
  bottle: point(5.96, 10.98),
}
export const jetty = point(2.54, 10.09)

function apple(b: Shapes, x = 0, y = 0, z = 0) {
  for (const sign of [-1, 1])
    b.add('fruit', sign < 0 ? '#ee3934' : '#f4462e', x + sign * 0.094, y, z, 0.28, 0.34, 0.32, 0, 0, -sign * 0.24)
  b.beam('#904729', x, y + 0.21, z, x + 0.1, y + 0.49, z, 0.042)
  b.add('leaf', '#86bd33', x - 0.11, y + 0.41, z, 0.225, 0.088, 0.12, 0, 0, -0.32)
  b.add('leaf', '#ffb68c', x - 0.19, y + 0.16, z + 0.24, 0.05, 0.083, 0.037, 0.46, 0, -0.38)
}
export function shell(b: Shapes, x: number, y: number, z: number, s: number) {
  for (let i = -4; i <= 4; i++) {
    const angle = i * 0.27
    const r = s * (0.46 - 0.009 * i * i)
    b.add('leaf', i % 2 ? '#ffada1' : '#ff847f', x + r * 0.66 * Math.sin(angle), y + r * 0.6 * Math.cos(angle), z,
      0.123 * s, r, 0.157 * s, -0.36, 0, -angle)
  }
  b.add('timber', '#ffd1ae', x, y - 0.11 * s, z, 0.45 * s, 0.19 * s, 0.2 * s)
  b.add('fruit', '#fff4ce', x, y + 0.055 * s, z + 0.14 * s, 0.115 * s, 0.115 * s, 0.115 * s)
}
export function treasure(id: Find) {
  const b = new Shapes()
  if (id === 'apple') apple(b)
  if (id === 'mushroom') mushroom(b, 0, -0.33, 0, 1.12)
  if (id === 'shell') shell(b, 0, -0.19, 0, 1)
  if (id === 'bottle') {
    b.add('post', '#50c8bc', 0, -0.05, 0, 0.235, 0.57, 0.235)
    b.add('fruit', '#5cd8c8', 0, 0.208, 0, 0.236, 0.178, 0.236)
    b.add('post', '#8ae6db', 0, 0.39, 0, 0.12, 0.26, 0.12)
    b.add('post', '#a65d2e', 0, 0.563, 0, 0.09, 0.115, 0.09)
    b.add('post', '#fff0b5', 0, -0.046, 0, 0.24, 0.334, 0.24)
    b.add('post', '#e64041', 0, -0.05, 0, 0.25, 0.048, 0.25)
    b.add('fruit', '#ef4444', 0, -0.061, 0.241, 0.095, 0.1, 0.029)
  }
  if (id === 'fish') {
    b.add('fruit', '#40bac2', 0, 0, 0, 0.48, 0.313, 0.233)
    b.add('leaf', '#ffe7a1', 0, -0.117, 0, 0.4, 0.204, 0.238)
    for (const s of [-1, 1])
      b.add('leaf', '#ff9464', -0.51, s * 0.11, 0, 0.108, 0.231, 0.094, 0, 0, s * 0.75)
    b.add('leaf', '#ffb54a', -0.13, 0, 0.21, 0.207, 0.111, 0.05, 0, 0, -0.36)
    for (const side of [-1, 1]) {
      b.add('fruit', '#492e3f', 0.266, 0.073, side * 0.19, 0.066, 0.072, 0.041)
      b.add('fruit', '#fffedd', 0.28, 0.104, side * 0.22, 0.018, 0.018, 0.016)
    }
  }
  if (id === 'butterfly') {
    b.add('fruit', '#6a3426', 0, 0, 0, 0.065, 0.253, 0.063)
    for (const s of [-1, 1]) {
      b.beam('#582e24', 0, 0.13, 0, 0.12 * s, 0.37, 0, 0.015)
      b.add('leaf', '#a43a27', 0.28 * s, 0.14, 0, 0.23, 0.41, 0.066, 0, 0, -0.86 * s)
      b.add('leaf', '#ffb425', 0.27 * s, 0.12, 0.03, 0.201, 0.355, 0.068, 0, 0, -0.86 * s)
      b.add('leaf', '#ff8325', 0.214 * s, -0.16, 0, 0.21, 0.19, 0.084)
      b.add('petal', '#fffbb9', 0.385 * s, 0.22, 0.1, 0.076, 0.084, 0.022)
    }
  }
  return b.build(false)
}

function fishingKit() {
  const rod = new Shapes()
  rod.beam('#945323', 0, 0, 0, 0.38, 1.75, 1.63, 0.066)
  rod.beam('#ffb53c', 0, 0, 0, 0.11, 0.5, 0.47, 0.092)
  rod.add('post', '#245165', 0.098, 0.36, 0.243, 0.156, 0.132, 0.156, 0, 0, Math.PI / 2)
  const float = new Shapes()
  float.add('fruit', '#f2423e', 0, 0.08, 0, 0.15, 0.21, 0.15)
  float.add('post', '#fff5ce', 0, 0.048, 0, 0.16, 0.118, 0.16)
  float.add('post', '#ffc53f', 0, 0.27, 0, 0.035, 0.22, 0.035)
  const line = new T.Mesh(new T.CylinderGeometry(0.013, 0.015, 1, 5), new T.MeshBasicMaterial({ color: 0xfff8d0 }))
  const pole = rod.build(false), bobber = float.build(false)
  const gear = new T.Group()
  gear.add(pole, bobber, line)
  gear.visible = false
  const tip = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  function cast(p: Point, progress: number, bite: number, reel: number) {
    gear.visible = true
    pole.position.set(p.x + 0.52, 0.71, p.z + 0.4)
    pole.rotation.x = -1.46 * (1 - progress) - reel * 0.62
    tip.set(0.38, 1.75, 1.63).applyQuaternion(pole.quaternion).add(pole.position)
    bobber.position.set(p.x + 0.38, -0.22 - 0.22 * bite, p.z + 3.7 - reel * 2.6)
      .lerp(tip, 1 - progress)
    bobber.position.y += 1.12 * Math.sin(Math.PI * progress) + 1.28 * reel ** 3
    line.position.lerpVectors(tip, bobber.position, 0.5)
    line.scale.y = tip.distanceTo(bobber.position)
    line.quaternion.setFromUnitVectors(up, tip.sub(bobber.position).normalize())
  }
  return { gear, cast, bobber }
}

// Unlit gold on a dark rim stays readable over leaves, sand and flowers.
function starMarker() {
  const corners = Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5, r = i % 2 ? 0.2 : 0.38
    return new T.Vector2(r * Math.sin(a), r * Math.cos(a))
  })
  const shape = new T.Shape()
  corners.forEach((corner, i) => {
    const before = corner.clone().lerp(corners[(i + 9) % 10], 0.3)
    const after = corner.clone().lerp(corners[(i + 1) % 10], 0.3)
    if (i) shape.lineTo(before.x, before.y)
    else shape.moveTo(before.x, before.y)
    shape.quadraticCurveTo(corner.x, corner.y, after.x, after.y)
  })
  shape.closePath()
  const rim = new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth: 0.01, bevelSize: 0.065, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 5 }),
    new T.MeshBasicMaterial({ color: '#7a3d1a' }),
  )
  const face = new T.Mesh(new T.ShapeGeometry(shape, 5), new T.MeshBasicMaterial({ color: '#ffd02e' }))
  face.position.z = 0.05
  return new T.Group().add(rim, face)
}

export function makeTreasures(models: T.Group[], view: T.Vector3) {
  const group = new T.Group()
  const trees = orchard.map((site, i) => {
    const { x, z, size, landing } = site
    const tree = new T.Group(), fruit = treasure('apple')
    tree.position.set(x, 0, z)
    models[i].position.set(-x, 0, -z)
    tree.add(models[i])
    group.add(tree)
    function reset() {
      tree.rotation.z = 0
      fruit.scale.setScalar(size)
      fruit.rotation.set(0, 0, 0)
      fruit.position.set(0.17 * size, 2.12 * size, 2.05 * size)
      tree.add(fruit)
    }
    function drop(fraction: number) {
      if (fruit.parent !== group) group.add(fruit)
      const fall = Math.min(1, fraction / 0.68)
      const bounce = fall < 1 ? 0 : 0.29 * Math.sin((fraction - 0.68) * Math.PI / 0.32)
      const startX = x + 0.17 * size
      fruit.position.set(startX + fraction * (landing.x - startX), size * (2.12 - 1.79 * fall ** 2 + bounce), landing.z)
      fruit.rotation.z = -0.44 * fraction
    }
    return { ...site, tree, fruit, reset, drop }
  })
  const nearTree = (p: Point) => trees.find(t => distance(p, t) < 1.83)
  const tools = new Shapes()
  tools.beam('#bd752a', 0, 0, 0, 0.86, 1.36, 0, 0.097)
  tools.add('ring', '#f47540', 1.19, 1.93, 0, 0.8, 0.8, 0.54)
  for (let i = -2; i <= 2; i++) {
    tools.beam('#fff6cf', 1.19 + i * 0.213, 1.44, 0, 1.19 + i * 0.213, 2.42, 0, 0.023)
    tools.beam('#fff6cf', 0.69, 1.93 + i * 0.213, 0, 1.69, 1.93 + i * 0.213, 0, 0.023)
  }
  const net = tools.build(false)
  const kit = fishingKit()
  const items = {
    shell: treasure('shell'), mushroom: treasure('mushroom'),
    bottle: treasure('bottle'), butterfly: treasure('butterfly'), fish: treasure('fish'),
  }
  const badge = starMarker()
  badge.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), view)
  const markers = [...Object.values(items), ...trees.map(t => t.fruit)].map(item => {
    const marker = badge.clone()
    group.add(marker)
    return { item, marker }
  })
  group.add(kit.gear)
  let active: Find | undefined
  function reset() {
    active = undefined
    for (const site of trees) site.reset()
    kit.gear.visible = false
    group.add(...Object.values(items))
    for (const item of Object.values(items)) {
      item.visible = true
      item.scale.setScalar(1)
      item.rotation.set(0, 0, 0)
    }
    items.shell.position.set(approaches.shell.x, 0.22, approaches.shell.z + 0.45)
    items.shell.rotation.x = -0.48
    items.bottle.position.set(approaches.bottle.x, 0.28, approaches.bottle.z + 0.5)
    items.bottle.rotation.z = -0.64
    items.mushroom.position.set(approaches.mushroom.x, 0.33, approaches.mushroom.z + 0.35)
    items.fish.position.set(3.8, -0.22, stops.dock.z + 3.1)
  }
  reset()
  const base = approaches.butterfly
  function update(t: number) {
    if (active !== 'butterfly') {
      items.butterfly.position.set(base.x + 0.6 * Math.sin(t), 1.21 + 0.18 * Math.cos(t * 3), base.z + 0.45 * Math.cos(t))
      items.butterfly.scale.x = 0.62 + Math.sin(t * 10) * 0.38
    }
    if (active !== 'bottle') items.bottle.position.y = 0.27 + 0.053 * Math.sin(t * 2)
    if (active !== 'fish') {
      items.fish.position.x = 3.48 + Math.sin(t) * 0.87
      items.fish.rotation.y = Math.cos(t) < 0 ? Math.PI : 0
    }
    for (const [i, { item, marker }] of markers.entries()) {
      marker.visible = !active
      if (active) continue
      const pulse = Math.sin(t * 3 + i * 3)
      marker.scale.setScalar(1 + 0.1 * pulse)
      // Moving along the view direction clears nearby leaves without shifting the star on screen.
      item.getWorldPosition(marker.position).addScaledVector(view, 0.6)
      marker.position.y += 0.85 + 0.06 * pulse
    }
  }
  const ring = new T.Mesh(new T.RingGeometry(0.57, 0.66, 48), new T.MeshBasicMaterial({ color: 0xffeca4 }))
  ring.rotation.x = -Math.PI / 2
  function mark(at?: Point) {
    if (!at) return ring.removeFromParent()
    if (!ring.parent) group.add(ring)
    ring.position.set(at.x, ground(at.x, at.z) + 0.08, at.z)
  }
  return { get active() { return active }, group, nearTree, trees, items, mark, net, kit, update, reset, focus(id: Find) { active = id } }
}
