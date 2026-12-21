import { distance, point, type Point } from './layout'

export const meadowEntry = point(-1.34, 3.17)
export const greenhouse = point(-4.1, -4.8)
export const windmill = point(4.65, -5.05)
export const pip = point(0.16, 0.04)
export const pond = point(5.35, 4.98)
export const patch = point(-4.77, 6.04)
export const home = point(-8.47, 0.27)
export const can = point(9.22, pond.z - 0.65)
export const meadowPlaces = {
  pip: { name: 'Pip', icon: 'paw', center: pip, height: 1.24, width: 1.03, at: point(1.57, 0.84) },
  greenhouse: { name: 'Greenhouse', icon: 'key', center: greenhouse, height: 1.81, width: 3.4, at: point(-4.1, -1.98) },
  windmill: { name: 'Windmill', icon: 'star', center: windmill, height: 2.55, width: 2.42, at: point(4.65, -2.58) },
  pond: { name: 'Lily Pond', icon: 'water', center: pond, height: 0, width: 3.36, at: point(9.17, pond.z + 0.52) },
  patch: { name: 'Berry patch', icon: 'berry', center: patch, height: 0.44, width: 2.74, at: point(-4.75, 3.71) },
  home: { name: 'Inn grounds', icon: 'back', center: home, height: 1.22, width: 1.27, at: point(-8.1, 1.82) },
}
export type MeadowPlace = keyof typeof meadowPlaces
export const meadowPaths = [
  [point(-15, 2.52), meadowPlaces.home.at, point(-4.89, 1.95), meadowEntry, point(0.63, 2.37), point(2.45, 1.62), point(2.92, -0.54), meadowPlaces.windmill.at, windmill],
  [greenhouse, meadowPlaces.greenhouse.at, point(-3.87, 0.22), point(-4.8, 2.16), meadowPlaces.patch.at],
  [point(-4.1, -1.65), point(-1.5, -2.2), point(2.45, -1.27), point(4.42, -2.46)],
  [point(0.69, 2.35), point(1.6, 3.71), point(1.79, pond.z), point(9.3, pond.z), point(9.84, 2.77), point(8.52, -0.35), point(4.65, -2.58)],
]
export const meadowTrees = [
  [-10.5, -4.8, 1.28], [-8.38, -6.7, 0.91], [0.59, -7.19, 1.02],
  [8.75, -6.04, 1.15], [10.44, -3.26, 0.86], [11.32, 0.6, 1.24],
  [-10.76, 5.6, 1.18], [-8.65, 8.99, 0.82], [0.33, 9.27, 0.73], [10.9, 9.62, 1.13],
]
export const pondEdge = (x: number, z: number) =>
  Math.hypot((x - pond.x) * 0.81, z - pond.z) - 2.48 + 0.14 * Math.sin(x * 1.55 + z) + 0.11 * Math.cos(z * 2.6)
export function meadowGround(x: number, z: number) {
  return pondEdge(x, z) < 0.2 && Math.abs(z - pond.z) < 0.64 ? 0.081 : 0
}
export function meadowWalkable(p: Point) {
  const { x, z } = p
  if (Math.abs(x) > 11.6 || z < -7.53 || z > 10.1) return false
  if (pondEdge(x, z) < 0.4 && Math.abs(z - pond.z) > 0.42) return false
  if (Math.abs(x - greenhouse.x) < 3.48 && Math.abs(z - greenhouse.z) < 2.54) return false
  if (Math.abs(x - patch.x) < 3 && Math.abs(z - patch.z) < 2.06) return false
  if (distance(p, windmill) < 2.12 || distance(p, home) < 0.9 ||
      distance(p, pip) < 1.03 || distance(p, can) < 0.58) return false
  return meadowTrees.every(([tx, tz, s]) => Math.hypot(x - tx, z - tz) > 0.4 + s * 0.46)
}
