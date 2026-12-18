import { test, expect } from 'bun:test'
import { makeNavigation, walkable } from '../src/world/navigation'
import { point, stops, start, distance, onBridge } from '../src/world/layout'
import { startingGame, complete, acorns, validSave, parseSave, fableArrived, fableSettled, nextMilestone, wardrobe, wings, dress, pending } from '../src/game/progress'

test('Every destination is reachable over dry land, bridge or pier', () => {
  const nav = makeNavigation()
  const locations = [start, ...Object.values(stops)]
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

test('Outfits and souvenirs share a balance and survive a save round trip', () => {
  const save = { ...startingGame(), total: 5, owned: ['bakery'], wearing: 'bakery' }
  const item = (id) => wardrobe.find((look) => look.id === id)
  expect(dress(save, item('bee'))).toBe(false)
  expect(dress(save, item('rain'))).toBe(true)
  expect(acorns(save)).toBe(1)
  expect(dress(save, item('artist'))).toBe(false)
  expect(save.wearing).toBe('rain')
  const restored = parseSave(JSON.parse(JSON.stringify(save)))
  expect(restored).toEqual(save)
  expect(dress(restored, item('bakery'))).toBe(true)
  expect(acorns(restored)).toBe(1)
  expect(validSave({ ...save, owned: ['bakery', 'bee'], wearing: 'bee' })).toBe(false)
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
  expect(fableArrived(save)).toBe(true)
  expect(fableSettled(save)).toBe(false)
  expect(nextMilestone(save).at).toBe(2)
  save.tasks[0].done = '2000-1-1'
  expect(complete(save, pending(save.tasks)[0])).toBe(true)
  expect(fableSettled(save)).toBe(true)
  expect(nextMilestone(save)).toBe(wings[0])
  expect(acorns(save)).toBe(2)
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
  expect(acorns(save)).toBe(8)
  dress(save, wings[0])
  expect(save.wearing).toBe('bakery')
  expect(acorns(save)).toBe(8)
  expect(validSave({ ...save, total: 2 })).toBe(false)
  expect(validSave({ ...save, wearing: 'unknown' })).toBe(false)
  expect(validSave({ ...save, owned: ['bakery', 'bakery'] })).toBe(false)
})
