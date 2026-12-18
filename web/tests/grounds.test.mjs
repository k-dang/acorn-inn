import { test, expect } from 'bun:test'
import { makeNavigation, walkable } from '../src/world/navigation'
import { finds, point, stops, start, distance, onBridge } from '../src/world/layout'
import { startingGame, complete, acorns, validSave, wings, dress, pending } from '../src/game/progress'

test('Every destination is reachable over dry land, bridge or pier', () => {
  const nav = makeNavigation()
  const locations = [start, ...Object.values(stops), ...finds.map((f) => f.at)]
  for (const a of locations)
    for (const b of locations) {
      if (a === b) continue
      const route = [a, ...nav(a, b)]
      expect(route.at(-1)).toEqual(b)
      let crossed = false
      for (let i = 1; i < route.length; i++) {
        const p = route[i - 1],
          q = route[i],
          n = Math.ceil(distance(p, q) / 0.008)
        for (let j = 1; j <= n; j++) {
          const v = point(p.x + ((q.x - p.x) * j) / n, p.z + ((q.z - p.z) * j) / n)
          if (!walkable(v)) throw Error('Blocked midway ' + JSON.stringify({ a, b, v }))
          crossed ||= onBridge(v.x, v.z)
        }
      }
      if (a === start && b === stops.bakery) expect(crossed).toBe(true)
    }
})
test('Purchases keep restoration, and repeat tasks pay once per local day', () => {
  const save = startingGame()
  const task = save.tasks[0]
  task.daily = true
  expect(complete(save, task)).toBe(true)
  expect(complete(save, task)).toBe(false)
  expect(pending(save.tasks)).toHaveLength(0)
  expect(complete(save, save.tasks[0])).toBe(false)
  expect(dress(save, wings[0])).toBe(false)
  save.lamp = 'rose'
  save.tasks[0].done = '2000-1-1'
  expect(complete(save, pending(save.tasks)[0])).toBe(true)
  save.cocoa = true
  for (let i = 3; i <= 20; i++) {
    const next = { title: 'Task ' + i, daily: false }
    save.tasks.push(next)
    complete(save, next)
    const unlocked = wings.find((w) => w.at === i)
    if (unlocked) expect(dress(save, unlocked)).toBe(true)
    expect(save.total).toBe(i)
    expect(validSave(save)).toBe(true)
  }
  expect(save.owned).toHaveLength(6)
  expect(acorns(save)).toBe(6)
  dress(save, wings[0])
  expect(save.wearing).toBe('bakery')
  expect(acorns(save)).toBe(6)
  expect(validSave({ ...save, total: 2 })).toBe(false)
  expect(validSave({ ...save, wearing: 'unknown' })).toBe(false)
  expect(validSave({ ...save, owned: ['bakery', 'bakery'] })).toBe(false)
})
