import { test, expect } from 'bun:test'
import { makeNavigation, walkable } from '../src/world/navigation'
import { point, stops, start, distance, onBridge, orchard } from '../src/world/layout'
import { meadowEntry, meadowPlaces, meadowWalkable, pond, pondEdge } from '../src/world/meadow-layout'
import { advanceMeadow, meadowRestored, meadowStep } from '../src/game/meadow'
import { collect, findIds, habitatSize, prepareRecipe, seasonalSoup, serve, canSail, checkIn, checkOut, invited, newAlbum } from '../src/game/album'
import { channels, dryGarden, islandWalkable, stars, wateredGarden, waterThrough } from '../src/world/island-layout'
import { approaches, jetty } from '../src/world/treasures'
import { startingGame, complete, acorns, validSave, parseSave, fableArrived, fableSettled, nextMilestone, wardrobe, wings, dress, pending } from '../src/game/progress'

test('Every destination is reachable over dry land, bridge or pier', () => {
  const nav = makeNavigation()
  const locations = [start, ...new Set([...Object.values(stops), ...Object.values(approaches), jetty])]
  for (const { at, landing } of orchard) {
    expect(nav(start, at).at(-1)).toEqual(at)
    expect(nav(at, landing)).toEqual([landing])
  }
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

test('A spring only feeds the garden through six connected turns', () => {
  for (const at of [...channels, ...stars]) expect(islandWalkable(at)).toBe(true)
  expect(waterThrough(dryGarden)).toBeLessThan(1)
  expect(waterThrough(wateredGarden)).toBe(6)
  for (let i = 0; i < channels.length; i++) {
    const broken = [...wateredGarden]
    broken[i]++
    expect(Math.floor(waterThrough(broken))).toBe(i)
  }
})

test('Gallery exhibits survive crafting, cooking and gifting on an older save', () => {
  const old = startingGame()
  delete old.album.collection
  old.album.found = [...findIds]
  const save = parseSave(old)
  const a = save.album
  const c = a.collection
  for (const id of findIds) expect(c[id]).toBe(1)
  collect(a, 'apple')
  expect(prepareRecipe(a, 'pie')).toBe(true)
  expect(c.apple).toBe(1)
  expect(prepareRecipe(a, 'soup')).toBe(true)
  expect(prepareRecipe(a, 'soup')).toBe(false)
  expect(prepareRecipe(a, 'strands')).toBe(true)
  collect(a, 'shell')
  expect(prepareRecipe(a, 'strands')).toBe(false)
  expect(c.shell).toBe(1)
  expect(serve(a, 'pie')).toBe(false)
  a.decor = { quilt: 0, lamp: 1, table: 2 }
  expect(checkIn(a, 'clover')).toBe(true)
  expect(serve(a, 'pie')).toBe(true)
  expect(serve(a, 'pie')).toBe(false)
  expect(c.soup).toBe(1)
  for (let i = 0; i < 7; i++) collect(a, 'fish')
  expect(c.fish).toBe(habitatSize)
  expect(a.found).toEqual(findIds)
  expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  for (const change of [{ pie: -1 }, { strands: 4 }, { apple: 0.2 }, { fish: 6 }]) {
    expect(parseSave({ ...save, album: { ...a, collection: { ...c, ...change } } })).toBeUndefined()
  }
  expect(new Set([11, 0, 2, 5, 8].map(seasonalSoup)).size).toBe(4)
})

test('An older keeper keeps their story and earns invitations from discoveries and island trips', () => {
  const { album, ...older } = startingGame()
  older.total = 8
  older.lamp = 'rose'
  const save = parseSave(older)
  expect(save).toEqual({ ...older, album })
  const a = save.album
  a.decor = { quilt: 0, lamp: 1, table: 2 }
  expect(checkIn(a, 'clover')).toBe(false)
  a.found.push('bottle', 'shell')
  expect(checkIn(a, 'clover')).toBe(true)
  expect(checkIn(a, 'clover')).toBe(false)
  expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  expect(checkOut(a)).toBe('clover')
  expect(checkIn(a, 'clover')).toBe(true)
  checkOut(a)
  expect(a.stays).toEqual(['clover'])
  expect(canSail(a, 'bay')).toBe(false)
  a.friends.shell = 0
  expect(canSail(a, 'bay')).toBe(true)
  expect(invited(a, 'pebble')).toBe(false)
  a.solved.push('bay')
  expect(checkIn(a, 'pebble')).toBe(false)
  a.decor.table = 1
  expect(checkIn(a, 'pebble')).toBe(true)
  expect(validSave(save)).toBe(true)
  expect(validSave({ ...save, total: 7 })).toBe(false)
  for (const change of [{ found: ['shell'] }, { found: ['bottle', 'bottle'] }, { friends: { bottle: 1 } },
    { friends: { shell: 2 } }, { solved: ['isle'] }, { guest: 'dusk' }, { decor: { ...a.decor, lamp: 5 } }]) {
    expect(parseSave({ ...save, album: { ...a, ...change } })).toBeUndefined()
  }
  expect(newAlbum()).toEqual(album)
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
  delete old.picnics
  const save = parseSave(old)
  expect(save.picnics).toEqual([])
  expect(validSave({ ...save, picnics: ['pip-jam'] })).toBe(false)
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
  const { picnics, ...previous } = save
  expect(parseSave(previous)).toEqual(save)
  expect(validSave({ ...save, picnics: ['pip-jam', 'pip-jam'] })).toBe(false)
  expect(validSave({ ...save, picnics: ['unknown'] })).toBe(false)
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
