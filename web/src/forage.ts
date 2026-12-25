import { finds, hostFor, type Find } from './game/album'
import { outing } from './ui/outing'
import { guidePoint } from './world/navigation'
import { approaches } from './world/treasures'
import { distance, type Point } from './world/layout'
import type { Grounds } from './world/scene'
import type { makeWorld } from './world/world'

export function forage(sc: Grounds, world: ReturnType<typeof makeWorld>, id: Find, together: boolean,
  collect: () => string, leave: (done?: boolean) => void, chime: (notes: number[]) => void) {
  const { hud, chapter, title, bar, guide, direct } = outing(sc, id, () => leave())
  const { treasures, player } = sc
  const { items, kit, mark } = treasures
  const zoom = sc.zoom()
  const site = treasures.nearTree(world.position()) ?? treasures.trees[0]
  const { tree, landing } = site
  const item = id === 'apple' ? site.fruit : items[id]
  const at = id === 'apple' ? site.at : approaches[id], info = finds[id]
  if (together) world.join(hostFor(id))
  player.carry()
  chapter.textContent = together ? 'With ' + hostFor(id).host : 'Field notes'
  document.getElementById('hud')!.append(hud)
  guide(info.action, info.clue + '. Follow the ring with arrows or drag.')
  let time = 0, progress = 0, nextRoute = 0
  let stage: 'walk' | 'shake' | 'drop' | 'collect' | 'net' | 'cast' | 'bite' | 'reel' | 'reach' | 'show' = 'walk'
  let target = at
  function guideWalk(pos: Point, destination: Point) {
    if (time >= nextRoute) {
      nextRoute = time + 0.16
      target = guidePoint(pos, world.route(pos, destination))
      mark(target)
    }
    direct(pos, target)
  }
  function reach(pos: Point) {
    stage = 'reach'
    time = 0
    mark()
    direct(pos)
    player.reach()
    world.face(0)
    world.stop()
  }
  function begin(pos: Point) {
    treasures.focus(id)
    world.stop()
    mark()
    direct(pos)
    sc.setZoom(id === 'fish' ? 1.55 : 1.87)
    time = 0
    if (id === 'apple') {
      stage = 'shake'
      world.face(Math.atan2(site.x - pos.x, site.z - pos.z))
      guide('← Shake left', 'Rock the branches left and right with arrows or drag.', 0)
    } else if (id === 'butterfly') {
      stage = 'net'
      player.carry(treasures.net)
      guide('Follow the skipper', 'Steer into the ring. Your net will scoop it up.')
      time = 0.15
    } else if (id === 'fish') {
      stage = 'cast'
      world.face(0)
      guide('Cast out ↓', 'Push down towards the sea, then watch the float.', 0)
    } else reach(pos)
  }
  function update(pos: Point, input: Point, dt: number) {
    time += dt
    if (stage === 'walk') {
      if (distance(pos, at) < (id === 'fish' ? 0.78 : 1.03) || (id === 'apple' && distance(pos, site) < 1.54)) {
        begin(pos)
        return true
      }
      guideWalk(pos, at)
      return false
    }
    if (stage === 'shake') {
      const sign = progress % 2 ? 1 : -1
      if (input.x * sign > 0.38) {
        progress++
        player.reach()
        chime([294 + progress * 48])
        title.textContent = progress % 2 ? 'Shake right →' : '← Shake left'
      }
      player.lean(-input.x)
      tree.rotation.z = -input.x * 0.117
      bar.value = progress / 4
      if (progress === 4) {
        stage = 'drop'
        time = 0
        player.lean(0)
        guide('Here it comes!', 'Watch where it lands.')
      }
      return true
    }
    if (stage === 'drop') {
      tree.rotation.z = -0.11 * Math.exp(-time * 6) * Math.cos(time * 16)
      site.drop(Math.min(1, time / 0.81))
      if (time >= 0.81) {
        stage = 'collect'
        world.face()
        nextRoute = 0
        guideWalk(pos, landing)
        guide('Gather the apple', 'Walk up to the fallen fruit.')
      }
      return true
    }
    if (stage === 'net' || stage === 'collect') {
      if (stage === 'net') {
        const d = Math.min(1, time * 2.6)
        item.position.set(at.x + d * (2.45 + 1.15 * Math.sin(time * 1.86)), 1.03 + 0.23 * Math.sin(time * 4),
          at.z + 0.43 * Math.sin(time * 2.6))
        item.scale.x = 0.62 + 0.38 * Math.cos(time * 12)
        mark(item.position)
        direct(pos, item.position)
      } else guideWalk(pos, landing)
      if ((stage === 'collect' || time > 0.52) && distance(pos, item.position) < 0.95) {
        reach(pos)
        return true
      }
      return false
    }

    if (stage === 'cast') {
      progress = Math.min(1, progress + Math.max(0, input.z) * dt * 2.5)
      kit.cast(pos, progress, 0, 0)
      bar.value = progress
      if (progress === 1) {
        stage = 'bite'
        time = progress = 0
        chime([392])
        guide('Watch the float…', 'Wait for the ribbonfin to tug the line.')
      }
      return true
    }
    if (stage === 'bite' || stage === 'reel') {
      if (stage === 'bite' && time > 1.58) {
        stage = 'reel'
        chime([784, 880])
        guide('A bite! Pull up ↑', 'Hold up to reel the fish in.', 0)
      }
      const bite = stage === 'reel' ? 0.69 + 0.31 * Math.sin(time * 15) : 0.14 * Math.sin(time * 5)
      if (stage === 'reel') progress = Math.min(1, progress + Math.max(0, -input.z) * dt * 0.91)
      kit.cast(pos, 1, bite, progress)
      item.position.copy(kit.bobber.position)
      item.position.x += Math.max(0, 1.58 - time) + 0.24
      item.rotation.y = Math.PI + Math.sin(time * 12) * 0.41
      bar.value = progress
      if (progress === 1) {
        kit.gear.visible = false
        reach(pos)
      }
      return true
    }
    if (stage === 'reach') {
      item.position.x += (pos.x + 0.48 - item.position.x) * dt * 6
      item.position.y += (0.61 - item.position.y) * dt * 6
      item.position.z += (pos.z + 0.46 - item.position.z) * dt * 6
      if (time >= 0.42) {
        stage = 'show'
        time = 0
        item.rotation.set(0, 0, 0)
        player.present(item)
        const reward = collect()
        if (id === 'fish') sc.setZoom(1.87)
        chime([659, 784, 988, 1319])
        guide(info.name, reward)
      }
      return true
    }
    if (time >= 1.69) leave(true)
    return true
  }
  world.steerWith(update)
  return () => {
    world.steerWith()
    mark()
    hud.remove()
    player.resetPose()
    treasures.reset()
    sc.setZoom(zoom)
    if (together) world.part()
  }
}
