import {
  Point,
  bridge,
  dock,
  inn,
  bakery,
  picnic,
  point,
  edge,
  onDock,
  distance,
  trees,
  fence,
  pointSegment,
  stones,
  start,
  snowBase,
  scopeBase,
  lanternBases,
  meadowGate,
} from './layout'

const step = 0.2,
  left = -14,
  top = -9,
  width = 146,
  height = 119
const fromIndex = (i: number) => point(left + (i % width) * step, top + Math.floor(i / width) * step)
const index = (p: Point) => Math.round((p.x - left) / step) + width * Math.round((p.z - top) / step)
const neighbors = [1, -1, width, -width, width + 1, width - 1, 1 - width, -1 - width]

export function walkable(p: Point) {
  const { x, z } = p
  if (x <= left + 0.2 || x >= 14.55 || z <= top + 0.2 || z >= 14.45) return false
  if (onDock(x, z) && Math.abs(x - dock.x) < 0.81) return true
  if (Math.abs(x - bridge.x) < 2.6 && Math.abs(z - bridge.z) < 0.74) return true
  if (edge(x, z) < 0.63) return false
  if (Math.abs(z - bridge.z) < 1.35 && Math.abs(x - bridge.x) < 2.51) return false
  if (Math.abs(x - dock.x) < 1.3 && z > 10.53) return false
  if (
    ((x - inn.x) / 3.18) ** 2 + ((z - inn.z) / 2.87) ** 2 < 1 ||
    (Math.abs(x - inn.x - 0.47) < 1.27 && z < inn.z + 3.31)
  )
    return false
  if (Math.abs(x - bakery.x) < 2.62 && Math.abs(z - bakery.z) < 1.79) return false
  if (distance(p, meadowGate) < 0.8) return false
  if (distance(p, point(picnic.x + 0.99, picnic.z - 0.3)) < 0.66) return false
  if (distance(p, point(picnic.x - 0.7, picnic.z - 0.3)) < 0.53) return false
  if (distance(p, snowBase) < 0.94 || distance(p, scopeBase) < 0.9) return false
  for (const lamp of lanternBases) if (distance(p, lamp) < 0.55) return false
  for (const [tx, tz, s] of trees) if (Math.hypot(x - tx, z - tz) < 0.44 + s * 0.39) return false
  for (const [sx, sz, r] of stones) if (Math.hypot(x - sx, z - sz) < 0.3 + r) return false
  for (const row of fence)
    for (let i = 1; i < row.length; i++) if (pointSegment(p, row[i - 1], row[i]) < 0.44) return false
  return true
}

export function clearLine(a: Point, b: Point, canWalk = walkable) {
  const steps = Math.ceil(distance(a, b) / 0.012)
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    if (!canWalk(point(a.x + t * (b.x - a.x), a.z + t * (b.z - a.z)))) return false
  }
  return true
}

// Flood the walkable grid once to exclude isolated pockets between scenery.
// Each tap searches only this small component, then straightens the route.
export function makeNavigation(canWalk = walkable, entry = start) {
  const grid = Uint8Array.from({ length: width * height }, (_, i) => Number(canWalk(fromIndex(i))))
  const queue = new Int32Array(grid.length),
    prev = new Int32Array(grid.length)
  function flood(first: number, last = -1) {
    prev.fill(-1)
    prev[first] = first
    queue[0] = first
    let end = 1
    for (let n = 0; n < end; n++) {
      const i = queue[n]
      for (const d of neighbors) {
        const j = i + d
        if (!grid[j] || prev[j] >= 0) continue
        if (Math.abs(d) > 1 && Math.abs(d) !== width) {
          const side = d > 0 ? width : -width
          if (!grid[i + side] || !grid[j - side]) continue
        }
        prev[j] = i
        queue[end++] = j
        if (j === last) return
      }
    }
  }
  flood(index(entry))
  const accessible: number[] = []
  for (let i = 0; i < grid.length; i++) {
    if (prev[i] === -1) grid[i] = 0
    else accessible.push(i)
  }
  function snap(p: Point) {
    const i = index(p)
    if (grid[i] && distance(fromIndex(i), p) < step) return i
    let nearest = 0,
      best = Infinity
    for (const cell of accessible) {
      const q = fromIndex(cell)
      const d = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
      if (d < best) {
        best = d
        nearest = cell
      }
    }
    return nearest
  }
  return function route(from: Point, to: Point) {
    const first = snap(from),
      last = snap(to)
    const dest = canWalk(to) && clearLine(fromIndex(last), to, canWalk) ? to : fromIndex(last)
    if (clearLine(from, dest, canWalk)) return [dest]
    flood(first, last)
    const back = [dest]
    for (let i = last; i !== first; i = prev[i]) back.push(fromIndex(i))
    back.push(fromIndex(first))
    const path: Point[] = []
    let at = from
    while (back.length) {
      let next = back.findIndex((p) => clearLine(at, p, canWalk))
      if (next < 0) next = back.length - 1
      at = back[next]
      path.push(at)
      back.length = next
    }
    return path
  }
}

export function followPath(pos: Point, path: Point[], left: number) {
  while (left > 0 && path.length) {
    const to = path[0], d = distance(pos, to)
    if (d > left) return point(pos.x + (to.x - pos.x) * left / d, pos.z + (to.z - pos.z) * left / d)
    pos = path.shift()!
    left -= d
  }
  return pos
}

// Paths for automatic walking skim obstacles. A person following an arrow
// with eight directions needs space on the outside of the first turn.
export function guidePoint(from: Point, path: Point[]) {
  const [corner, next] = path
  if (!next) return corner
  const a = Math.max(0.01, distance(from, corner))
  const b = distance(corner, next)
  const x = (corner.x - from.x) / a - (next.x - corner.x) / b
  const z = (corner.z - from.z) / a - (next.z - corner.z) / b
  for (const margin of [0.82, 0.42, 0.2]) {
    const wide = point(corner.x + x * margin, corner.z + z * margin)
    if (clearLine(from, wide)) return wide
  }
  return corner
}

export function moveBy(p: Point, dx: number, dz: number, canWalk = walkable) {
  // Axis sliding keeps keyboard and touch steering smooth along fences.
  const target = point(p.x + dx, p.z + dz)
  if (canWalk(target)) return target
  target.x = p.x
  if (dz && canWalk(target)) return target
  target.x += dx
  target.z = p.z
  return canWalk(target) ? target : p
}
