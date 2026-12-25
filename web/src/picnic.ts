import * as T from 'three'
import { makeResident } from './characters/residents'
import { harvestAt } from './game/meadow'
import { picnicMemories, type PicnicMemory, type Save } from './game/progress'
import { outing } from './ui/outing'
import { flower, strawberry } from './world/garden'
import { distance, ground, point, smooth, stops, type Point } from './world/layout'
import { patch, meadowPlaces } from './world/meadow-layout'
import { berryBasket, picnicBuns, wateringCan } from './world/meadow-landmarks'
import type { Grounds } from './world/scene'
import { Shapes } from './world/shapes'
import type { makeWorld } from './world/world'

export function makePicnic(sc: Grounds, world: ReturnType<typeof makeWorld>, state: Save,
  leave: () => void, checkpoint: (step: 'water' | 'pick') => void,
  share: (memory: PicnicMemory) => boolean, chime: (notes: number[]) => void) {
  const { hud, chapter, title, bar, arrow, guide, direct } = outing(sc, 'berry', leave)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const pip = makeResident('pip')
  const can = wateringCan(true)
  const baskets = [0, 1, 2, 3].map(berryBasket)
  const fruit = new Shapes()
  strawberry(fruit, 0, 0, 0, 0.4)
  const bloom = new Shapes()
  flower(bloom, 0, 0, 0, 0.39, '#fff5d2', '#ffb529')
  const plants = [-2, 0, 2].map(offset => ({
    at: point(patch.x + offset, 3.56),
    berry: fruit.build(false),
    bloom: bloom.build(false),
  }))

  function jamJar() {
    const b = new Shapes()
    b.add('post', '#c43244', 0, 0.35, 0, 0.36, 0.65, 0.36)
    b.add('post', '#fff0c2', 0, 0.35, 0, 0.37, 0.28, 0.37)
    b.add('post', '#ef6352', 0, 0.72, 0, 0.39, 0.14, 0.39)
    strawberry(b, 0, 0.36, 0.39, 0.12)
    return b.build(false)
  }
  const treats = { jam: jamJar(), buns: picnicBuns() }
  const pot = new Shapes()
  pot.add('post', '#397975', 0, 0.31, 0, 0.68, 0.58, 0.68)
  pot.add('post', '#cb283b', 0, 0.61, 0, 0.62, 0.04, 0.62)
  pot.add('ring', '#ffca75', 0, 0.62, 0, 0.77, 0.77, 0.35, Math.PI / 2)
  const pan = pot.build(false)
  const stick = new Shapes()
  stick.beam('#a25e26', 0.26, 0.6, 0, 0.54, 1.54, 0, 0.08)
  const spoon = stick.build(false)
  pan.add(spoon)
  const dough = picnicBuns()
  const markers = Array.from({ length: 3 }, () => {
    const ring = new T.Mesh(new T.RingGeometry(0.52, 0.62, 48), new T.MeshBasicMaterial({ color: '#fff5a2' }))
    ring.rotation.x = -Math.PI / 2
    return ring
  })
  const drops = Array.from({ length: 10 }, () =>
    new T.Mesh(new T.SphereGeometry(0.077, 7, 5), new T.MeshBasicMaterial({ color: '#80e9ff' })))
  const stations = [point(-2.25, 1.35), point(2.25, 1.35)]
  const friends = [point(-0.35, 5.4), point(2.75, 5.08)]
  const gate = meadowPlaces.home.at
  const exit = point(0, 3.98)
  const lawnEntry = point(1.72, 4.1)
  let stage: 'water' | 'pick' | 'trail' | 'choose' | 'cook' | 'leave' | 'walk' | 'share' | 'meal' = 'water'
  let reward: PicnicMemory | undefined
  let recipe: keyof typeof treats = 'jam'
  let elapsed = 0, progress = 0, angle = 0, lastDirection = 0, pause = 0
  let target: Point | undefined
  let nextRoute = 0
  let previousZoom: number | undefined
  let count = 0
  function place(obj: T.Object3D, at: Point, height = 0) {
    sc.player.root.parent!.add(obj)
    obj.position.set(at.x, height, at.z)
  }
  function mark(...points: Point[]) {
    target = stage === 'choose' || stage === 'share' ? undefined : points[0]
    markers.forEach((ring, i) => {
      if (!points[i]) return ring.removeFromParent()
      const p = points[i]
      place(ring, p, (sc.room ? 0 : ground(p.x, p.z)) + 0.07)
    })
  }
  function row(water: boolean) {
    stage = water ? 'water' : 'pick'
    count = 0
    sc.player.carry(water ? can : baskets[0])
    for (const p of plants) {
      p.bloom.visible = false
      p.berry.visible = !water
      p.berry.scale.setScalar(1)
      place(p.berry, point(p.at.x, 4.68), 0.85)
      place(p.bloom, point(p.at.x, 4.68), 0.85)
    }
    chapter.textContent = 'Strawberry Meadow'
    if (water) {
      drops.forEach(drop => { drop.visible = false; place(drop, patch) })
      guide('Water the row · 0/3', 'Walk left through the rings. Use arrows or drag to steer.', 0)
      mark(...plants.map(p => p.at).reverse())
    } else {
      guide('Fill the basket · 0/3', 'Walk right along the row to pick the ripe berries.', 0)
      mark(...plants.map(p => p.at))
    }
  }
  function bakery() {
    stage = 'choose'
    world.jump('bakery', point(0, 2.72), false, 1.09)
    sc.player.carry(baskets[3])
    dough.rotation.y = 0
    place(pan, point(stations[0].x, 0.28))
    place(dough, point(stations[1].x, 0.28))
    dough.scale.setScalar(1.45)
    chapter.textContent = 'Strawberry Bakery'
    guide('Cook with Maple', 'Walk up to the jam pot on the left or the paw buns on the right.')
    mark(...stations)
  }
  function lawn() {
    stage = 'walk'
    world.jump('', stops.bakery, false, 1.58)
    sc.player.carry(treats[recipe])
    place(pip.root, point(0.73, 6.14))
    pip.root.rotation.y = 0.32
    chapter.textContent = 'Picnic lawn'
    guide('Carry your treat across the bridge', 'Follow the golden ring to the picnic lawn.')
    nextRoute = 0
    mark()
  }
  function serve(fable: boolean) {
    const memory: PicnicMemory = `${fable ? 'fable' : 'pip'}-${recipe}`
    const [friend, food, quote] = picnicMemories[memory]
    if (share(memory)) reward = memory
    stage = 'meal'
    progress = 0
    mark()
    world.jump('', point(1.42, 6.83), false, 1.93)
    world.face(fable ? 0.53 : -0.53)
    sc.player.reach()
    sc.fable.pages.visible = false
    place(pip.root, point(0.05, 6.05))
    const dish = treats[recipe]
    place(dish, point(fable ? 2.94 : 0.44, 7.18), 0.05)
    dish.rotation.set(0, 0, 0)
    dish.scale.setScalar(0.92)
    guide(food + ' with ' + friend, '“' + quote + '” · One extra for a guest!')
    chime([523, 659, 784, 1047])
  }
  function update(pos: Point, input: Point, dt: number) {
    elapsed += dt
    const moving = Math.hypot(input.x, input.z) > 0.3
    if (!sc.room) pip.update(elapsed, sc.player.seated)
    if (stage === 'meal') {
      progress += dt
      sc.player.sit(smooth(0.2, 0.62, progress) * (1 - smooth(2.44, 2.84, progress)))
      if (progress >= 2.84) leave()
      return true
    }
    for (const ring of markers) ring.scale.setScalar(reduced ? 1 : 1 + Math.sin(elapsed * 5) * 0.08)
    direct(pos, target)
    if (pause > 0) {
      pause -= dt
      return true
    }
    if (stage === 'water' || stage === 'pick') {
      const water = stage === 'water'
      const plant = plants[water ? 2 - count : count]
      const close = distance(pos, plant.at) < 0.8
      drops.forEach((drop, i) => {
        drop.visible = water && close
        if (!drop.visible) return
        const t = (elapsed * 2.4 + i / drops.length) % 1
        drop.position.set(pos.x + (plant.at.x - pos.x) * t, 1.1 + Math.sin(t * Math.PI) * 0.55 - t * 0.36, pos.z + t * 1.15)
      })
      if (!close) {
        progress = 0
        return false
      }
      if (!progress) sc.player.reach()
      progress += dt
      const fraction = Math.min(1, progress / (water ? 0.52 : 0.32))
      bar.value = (count + fraction) / 3
      const crop = water ? plant.bloom : plant.berry
      crop.visible = true
      crop.scale.setScalar(water ? fraction : 1 - fraction)
      if (!water) plant.berry.position.lerpVectors(
        new T.Vector3(plant.at.x, 0.85, 4.68), new T.Vector3(pos.x, 1.1, pos.z), fraction)
      if (fraction < 1) return true
      progress = 0
      drops.forEach(d => d.visible = false)
      count++
      chime([water ? 392 + count * 44 : 523 + count * 88])
      if (!water) {
        plant.berry.visible = false
        sc.player.carry(baskets[count])
      }
      if (count < 3) {
        const remaining = water ? plants.slice(0, 3 - count).reverse() : plants.slice(count)
        mark(...remaining.map(p => p.at))
        guide((water ? 'Water the row' : 'Fill the basket') + ' · ' + count + '/3',
          water ? 'Keep walking left along the patch.' : 'Walk right beside the ripe berries.', count / 3)
      } else if (water) {
        checkpoint('water')
        if (state.total >= harvestAt) {
          row(false)
          pause = 0.48
        }
      } else {
        checkpoint('pick')
        stage = 'trail'
        sc.player.present(baskets[3])
        world.celebrate()
        guide('A basket for Maple', 'Walk up and left to the trail sign for the bakery.')
        mark(gate)
      }
      return true
    }
    if (stage === 'trail' && distance(pos, gate) < 0.88) {
      bakery()
      return true
    }
    if (stage === 'choose') {
      const station = stations.findIndex(p => distance(pos, p) < 0.87)
      if (station < 0) return false
      recipe = station ? 'buns' : 'jam'
      stage = 'cook'
      sc.player.carry()
      mark()
      world.stop()
      progress = angle = lastDirection = 0
      spoon.rotation.y = 0
      if (station) guide('Knead the dough', 'Push left, then right. Alternate three times to shape the buns.', 0)
      else guide('Stir the jam', 'Circle the stick or roll through ↑ → ↓ ← twice.', 0)
      return true
    }
    if (stage === 'cook') {
      if (recipe === 'jam') {
        if (moving) {
          const next = Math.atan2(input.z, input.x)
          const delta = next - angle
          const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
          if (lastDirection && Math.abs(turn) < 2.5) progress += turn
          angle = next
          lastDirection = 1
          spoon.rotation.y = -progress
        }
        bar.value = Math.abs(progress) / (Math.PI * 3.5)
      } else {
        if (input.x * (progress % 2 ? 1 : -1) > 0.45) {
          progress++
          sc.player.reach()
          title.textContent = progress % 2 ? 'Push right →' : '← Push left'
        }
        dough.scale.y = 1.45 - Math.abs(input.x) * 0.64
        dough.rotation.y = input.x * 0.38
        bar.value = progress / 6
      }
      if (bar.value >= 1) {
        stage = 'leave'
        chime([659, 784, 988])
        sc.player.present(treats[recipe])
        world.celebrate()
        world.stop()
        guide(recipe === 'jam' ? 'First-pick jam!' : 'Paw buns are ready!', 'Walk down the red carpet to the exit.')
        mark(exit)
      }
      return true
    }
    if (stage === 'leave' && distance(pos, exit) < 0.88) {
      lawn()
      return true
    }
    if (stage === 'walk') {
      if (distance(pos, lawnEntry) < 1.55 || friends.some(p => distance(pos, p) < 1.2)) {
        stage = 'share'
        guide('Who gets the first bite?', 'Walk to Pip on the left or Fable on the right.')
        mark(...friends)
      } else if (elapsed >= nextRoute) {
        nextRoute = elapsed + 0.26
        const path = world.route(pos, lawnEntry)
        mark(path.find(p => distance(pos, p) > 0.55) ?? lawnEntry)
      }
    }
    if (stage === 'share') {
      const friend = friends.findIndex(p => distance(pos, p) < 0.96)
      if (friend >= 0) {
        serve(friend === 1)
        return true
      }
    }
    return false
  }

  return {
    get active() { return previousZoom !== undefined },
    enter(step: 'water' | 'pick' | 'bake') {
      if (previousZoom !== undefined) return
      previousZoom = sc.zoom()
      document.getElementById('hud')!.append(hud)
      world.steerWith(update)
      pause = progress = 0
      arrow.hidden = true
      if (step === 'bake') bakery()
      else {
        world.jump('meadow', point(step === 'water' ? -1.51 : -7.98, 3.53), false, 1.88)
        row(step === 'water')
      }
    },
    exit() {
      if (previousZoom === undefined) return
      const zoom = previousZoom
      previousZoom = undefined
      world.steerWith()
      hud.remove()
      sc.player.resetPose()
      sc.fable.pages.visible = true
      for (const obj of [...markers, ...drops, ...plants.flatMap(p => [p.berry, p.bloom]), pan, dough, pip.root, ...Object.values(treats)]) {
        obj.removeFromParent()
      }
      const { room, at } = world.location()
      world.jump(room, room === 'meadow' ? meadowPlaces.patch.at : at, sc.indoors, zoom)
      const earned = reward
      reward = undefined
      return earned
    },
  }
}
