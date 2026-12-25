import { distance, point, type Point } from './layout'
import type { Island } from '../game/album'

export const arrival = point(0, 7.2)
export const islandEdge = (x: number, z: number) =>
  8.22 - Math.hypot(x * 0.938, 1.078 * z) + 0.25 * Math.sin(2.53 * x) * Math.sin(z * 1.621)
export function islandWalkable(p: Point) {
  if (Math.abs(p.x) <= 0.92 && p.z > 5.6 && p.z < 8.39) return true
  return islandEdge(p.x, p.z) > 1.09 && Math.abs(p.x) <= 5.75 && p.z > -4.41 && p.z < 5.65
}

export const channels = [
  point(-3.6, -1.8), point(0, -1.8), point(3.6, -1.8),
  point(3.6, 1.8), point(0, 1.8), point(-3.6, 1.8),
]
// Clockwise ports are north, east, south, west. Each channel starts with a
// north inlet and either an east outlet (elbow) or a south outlet (straight).
export const ports = [[0, 1], [3, 1], [3, 2], [0, 3], [1, 3], [1, 2]]
export const dryGarden = [3, 0, 1, 1, 2, 0]
export const wateredGarden = [0, 1, 2, 3, 1, 1]
export function waterThrough(turns: number[]) {
  for (const [i, [from, to]] of ports.entries()) {
    const a = turns[i] % 4, b = (a + (i === 1 || i === 4 ? 2 : 1)) % 4
    if (a !== from && b !== from) return i
    if (a !== to && b !== to) return i + 0.5
  }
  return channels.length
}

export const stars = [
  point(0, 3.83), point(-3.72, 1.95), point(-4.24, -3.34),
  point(-1.46, -1.73), point(1.46, -1.73), point(4.24, -3.34), point(3.72, 1.95),
]
export function islandSpot(id: Island, pos: Point) {
  const list = id === 'bay' ? channels : stars
  return list.findIndex(p => distance(p, pos) < (id === 'bay' ? 1.52 : 0.91))
}
