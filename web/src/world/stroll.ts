import type { Find } from '../game/album'
import { clamp, distance, point, type Point } from './layout'
import { clearLine, followPath, type makeNavigation, walkable } from './navigation'
import type { Grounds } from './scene'

const strolls: Record<Find, [Point, Point]> = {
  apple: [point(-8.2, 3.4), point(-9.9, 2.2)],
  shell: [point(-1.98, 11.01), point(1.39, 10.54)],
  mushroom: [point(-5.6, 8.8), point(-6.1, 10.2)],
  butterfly: [point(-7.85, 1.97), point(-4.54, 1.34)],
  fish: [point(3.82, 12.25), point(3.65, 10.54)],
  bottle: [point(5.92, 9.76), point(6.9, 10.97)],
}

// Keep the right paw free for the find. On the narrow pier the friend stands
// upstage instead. Both the keeper and their companion use the same paths.
function beside(p: Point) {
  for (const [x, z] of [[-1.82, -0.12], [-1.5, -1], [-1.57, 0.93], [1.96, -0.24], [1.62, -1], [0, -1.84], [0, 1.85]]) {
    const q = point(p.x + x, p.z + z)
    if (walkable(q) && clearLine(p, q)) return q
  }
  return p
}

export function makeStroll(sc: Grounds, route: ReturnType<typeof makeNavigation>) {
  let id: Find, at: Point, path: Point[] = []
  let together = false, wait = 0, pace = 0, heading = 0
  function start(key: Find, keeper?: Point) {
    id = key
    together = !!keeper
    at = keeper ? beside(keeper) : strolls[id][0]
    path = []
    wait = keeper ? 0 : 5
    heading = 0.24
    sc.moveVisitor(at, heading, 0)
  }
  function update(pos: Point, dt: number, approaching: boolean) {
    if (!at || sc.room) return
    const before = at
    const d = distance(pos, at)
    const listening = approaching || (!together && d < 1.93)
    if (!listening) {
      wait -= dt
      if (wait <= 0) {
        if (together) {
          if (d > 2.23 || d < 1.45 || sc.treasures.active) {
            const target = beside(pos)
            path = target === pos && d < 2 ? [] : route(at, target)
          }
          wait = 0.23
        } else if (!path.length) {
          const [a, b] = strolls[id]
          path = route(at, distance(at, a) < 0.12 ? b : a)
        }
      }
      if (path.length) {
        at = followPath(at, path, dt * (together ? 5.62 : 1.05))
        if (!together && !path.length) wait = 7
      }
    }
    const step = distance(at, before)
    pace += step * 4.9
    const facing = step > 0.005 ? Math.atan2(at.x - before.x, at.z - before.z) :
      together || listening ? clamp((pos.x - at.x) * 0.37, -0.82, 0.82) : 0.24
    const delta = facing - heading
    heading += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-11 * dt))
    sc.moveVisitor(at, heading, step > 0.005 ? Math.abs(Math.sin(pace)) * 0.082 : 0)
  }
  return {
    start, update,
    get at() { return at },
    part() {
      together = false
      path = route(at, strolls[id][0])
      wait = 1.4
    },
  }
}
