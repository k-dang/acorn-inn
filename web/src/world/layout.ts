// World units are metres. +z faces the beach and the camera.
export type Point = { x: number; z: number }
export const point = (x: number, z: number): Point => ({ x, z })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export function smooth(min: number, max: number, x: number) {
  const t = clamp((x - min) / (max - min), 0, 1)
  return t * t * (3 - 2 * t)
}
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}

export const inn = point(-5.15, -5.95)
export const bakery = point(6.63, -5.9)
export const mailbox = point(-2.38, -3.34)
export const start = point(-0.7, 2.15)
export const bridge = point(2.1, -1.65)
export const dock = point(3.35, 12.6)
export const picnic = point(2.0, 6.3)
export const stops = {
  inn: point(inn.x + 0.47, inn.z + 3.67),
  mail: point(mailbox.x, mailbox.z + 1.04),
  bakery: point(bakery.x, bakery.z + 2.1),
  picnic: point(picnic.x - 0.9, picnic.z - 0.94),
  dock: point(dock.x, dock.z + 1.1),
}
export type Stop = keyof typeof stops
export const names: Record<Stop, string> = {
  inn: 'Acorn Inn',
  mail: 'Mailbox',
  bakery: 'Strawberry Bakery',
  picnic: 'Picnic lawn',
  dock: 'Shell pier',
}
export const finds = [
  { id: 'berry', name: 'Wild strawberry', at: point(-5.47, 2.81) },
  { id: 'flower', name: 'Golden daisy', at: point(10.45, -1.25) },
  { id: 'mushroom', name: 'Button mushroom', at: point(-5.55, 7.62) },
  { id: 'shell', name: 'Pink shell', at: point(-0.45, 11.15) },
] as const
export type Find = (typeof finds)[number]['id']
export function river(z: number) {
  return (
    bridge.x +
    2.55 * smooth(-6, -12, z) -
    0.6 * smooth(-3, -6, z) +
    8.6 * smooth(0.05, 9.1, z) +
    0.075 * Math.sin(z * 1.45)
  )
}
export function halfWidth(z: number) {
  return 1.31 + 0.1 * Math.cos(z * 1.2) + 0.88 * smooth(1.1, 4.6, z) + 0.6 * smooth(9, 13, z)
}
export const coast = (x: number) =>
  12.25 -
  0.55 * Math.sin(x * 0.44) +
  0.23 * Math.cos(x * 1.6) +
  0.04 * x +
  5.3 * smooth(-1.75, -9.3, x) +
  3.37 * smooth(13, 19, x)
export const edge = (x: number, z: number) => Math.min(Math.abs(x - river(z)) - halfWidth(z), coast(x) - z)
export const onBridge = (x: number, z: number) =>
  Math.abs(x - bridge.x) <= 2.4 && Math.abs(z - bridge.z) < 0.97
export const onDock = (x: number, z: number) => Math.abs(x - dock.x) < 1.06 && z > 10.28 && z < 14.49
export function ground(x: number, z: number) {
  if (onBridge(x, z)) return 0.1 + 0.39 * (1 - ((x - bridge.x) / 2.4) ** 2)
  if (onDock(x, z)) return 0.13
  return -0.24 * smooth(1.2, -0.25, coast(x) - z)
}

export const trails = [
  [point(-16, 2.4), point(-9.9, 1.02), point(-5.5, 1.66), start, point(1.4, 2.83), point(3.41, 3.32)],
  [point(-4.68, -3.7), point(-4.85, -1.5), point(-3.9, 0.1), point(-2.7, 1.92)],
  [
    point(-1.28, 2.2),
    point(-0.24, 0.18),
    point(0.25, -1.66),
    bridge,
    point(4.5, -1.66),
    point(6.14, -2.56),
    point(7, -4.7),
  ],
  [point(5.32, -2.02), point(6.43, -0.04), point(10.06, 1.18), point(14.9, -0.9), point(19.3, -1.2)],
  [start, point(-1.63, 4.45), point(-1.4, 6.96), point(0.75, 9.24), point(2.65, 10.84)],
]

// Large props share their placement with navigation.
export const trees = [
  [-8.84, -3.91, 0.97, 1],
  [-9.55, -7.47, 1.15, 0],
  [-1.45, -7.86, 0.85, 0],
  [-11.18, -0.46, 0.98, 2],
  [-10.33, 4.75, 1.02, 0],
  [-7.78, 5.62, 0.82, 2],
  [-8.4, 8.23, 0.79, 0],
  [-4.03, 8.74, 0.7, 3],
  [-12.9, 7.14, 0.93, 1],
  [11.47, -5.6, 1.06, 0],
  [13.16, -3.95, 0.83, 3],
  [14.25, 2.65, 1.1, 1],
  [10.3, 3.27, 0.76, 2],
  [6.88, 7.23, 0.72, 0],
  [5.02, 9.04, 0.55, 3],
  [14.14, 7.29, 1.13, 0],
  [-11.6, 11.18, 0.87, 2],
  [-8.24, 12.39, 0.92, 2],
  [-6.18, 13.69, 0.76, 3],
  [-3.79, 11.52, 0.63, 0],
  [-12.7, 14.04, 1.11, 3],
  [-15.57, 2.53, 1.4, 3],
  [-14.55, -5.7, 1, 0],
  [-13.6, -7.89, 1.3, 3],
  [12.7, -8.26, 0.89, 1],
]
export const fence = [
  [
    point(-10, -6.4),
    point(-10.18, -4.05),
    point(-9.72, -2.11),
    point(-8.68, -0.85),
    point(-7.36, -0.39),
    point(-5.85, -0.4),
  ],
  [
    point(-3.27, -0.13),
    point(-2.05, -0.42),
    point(-1.3, -1.64),
    point(-1.28, -3.55),
    point(-1.53, -5.1),
    point(-1.88, -6.83),
  ],
]
export const snowBase = point(9.46, -2.72)
export const scopeBase = point(4.15, 8.38)
export const lanternBases = [point(-3.15, 4.8), point(-2.9, 7.46), point(0.03, 6.83), point(1.92, 7.94)]
export const pedestals = [snowBase, scopeBase, ...lanternBases]
export const stones = [
  [-5.7, 4.61, 0.58],
  [-4.93, 4.95, 0.38],
  [-4.46, 8.05, 0.5],
  [-0.1, 8.59, 0.46],
  [5.48, 7.5, 0.67],
  [5.12, 7.94, 0.42],
  [11.4, -5.07, 0.64],
  [-9.33, 0.44, 0.4],
  [-10.66, 7.22, 0.65],
  [12.2, 3.7, 0.54],
  [-8.45, 10.12, 0.34],
]
export function pointSegment(p: Point, a: Point, b: Point) {
  const x = b.x - a.x,
    z = b.z - a.z
  const t = clamp(((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z), 0, 1)
  return Math.hypot(p.x - a.x - t * x, p.z - a.z - t * z)
}
export function trailDistance(p: Point) {
  let d = Infinity
  for (const path of trails)
    for (let i = 1; i < path.length; i++) d = Math.min(d, pointSegment(p, path[i - 1], path[i]))
  return d
}
