import { test, expect } from 'bun:test'
import { makeNavigation, walkable } from '../src/world/navigation'
import { point, stops, start, distance, onBridge } from '../src/world/layout'
import { meadowEntry, meadowPlaces, meadowWalkable, pond, pondEdge } from '../src/world/meadow-layout'
import { advanceMeadow, meadowRestored, meadowStep } from '../src/game/meadow'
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

test('Meadow paths reach every stop and cross Lily Pond on the stepping stones', () => {
  const route = makeNavigation(meadowWalkable, meadowEntry)
  const points = [meadowEntry, ...Object.values(meadowPlaces).map(p => p.at)]
  for (const from of points) for (const to of points) {
    if (from === to) continue
    const path = [from, ...route(from, to)]
    expect(path.at(-1)).toEqual(to)
    let crossed = false
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], n = Math.ceil(distance(a, b) / 0.01)
      for (let j = 0; j <= n; j++) {
        const p = point(a.x + (b.x - a.x) * j / n, a.z + (b.z - a.z) * j / n)
        if (!meadowWalkable(p)) throw Error('Blocked meadow path ' + JSON.stringify({ from, to, p }))
        if (pondEdge(p.x, p.z) < -1) {
          if (Math.abs(p.z - pond.z) > 0.42) throw Error('Off the stones')
          crossed = true
        }
      }
    }
    if (from === meadowPlaces.patch.at && to === meadowPlaces.pond.at) expect(crossed).toBe(true)
  }
})

test('Older saves can restore the meadow in order and receive one free outfit', () => {
  const old = { ...startingGame(), total: 24, owned: ['rain'], wearing: 'rain' }
  delete old.meadow
  const save = parseSave(old)
  expect(meadowStep(save).id).toBe('meet')
  expect(advanceMeadow(save, 'meet')).toBe(false)
  expect(parseSave({ ...save, meadow: 1 })).toBeUndefined()
  expect(advanceMeadow({ ...save, total: 35 }, 'bake')).toBe(false)
  const gift = wardrobe.find(look => look.id === 'berry')
  expect(dress({ ...save, total: 35 }, gift)).toBe(false)
  for (const [total, steps] of [[25, ['meet', 'mend']], [28, ['mill']], [31, ['fill', 'water']], [35, ['pick', 'bake']]]) {
    expect(advanceMeadow(save, steps[0])).toBe(false)
    save.total = total
    for (const id of steps) {
      expect(advanceMeadow(save, id)).toBe(true)
      expect(advanceMeadow(save, id)).toBe(false)
      expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
    }
  }
  expect(meadowRestored(save)).toBe(true)
  expect(save.owned).toEqual(['rain', 'berry'])
  expect(dress(save, gift)).toBe(true)
  expect(acorns(save)).toBe(33)
  expect(validSave({ ...save, meadow: 6 })).toBe(false)
  expect(validSave({ ...save, meadow: 8 })).toBe(false)
  expect(validSave({ ...save, owned: [], wearing: '' })).toBe(false)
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
