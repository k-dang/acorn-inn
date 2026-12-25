import { islands, type Island } from './game/album'
import { outing } from './ui/outing'
import { arrival, channels, islandSpot, stars } from './world/island-layout'
import type { Point } from './world/layout'
import type { Grounds } from './world/scene'
import { jetty } from './world/treasures'
import type { makeWorld } from './world/world'

export function voyage(sc: Grounds, world: ReturnType<typeof makeWorld>, id: Island, solved: boolean,
  leave: () => void, reward: () => void, chime: (notes: number[]) => void, shortcuts: boolean) {
  const moon = id === 'isle', info = islands[id], zoom = sc.zoom()
  const { hud, chapter, guide, arrow } = outing(sc, moon ? 'star' : 'shell', leave)
  const home = hud.querySelector('button')!
  home.setAttribute('aria-label', 'Return to Shell pier')
  const action = document.createElement('button')
  action.className = 'channel-turn'
  action.textContent = shortcuts ? 'Turn channel · E' : 'Turn channel'
  action.hidden = arrow.hidden = true
  action.onclick = turn
  hud.querySelector('.outing-guide')!.append(action)
  chapter.textContent = info.name
  document.getElementById('hud')!.append(hud)
  world.jump(id, arrival, false)
  const puzzle = sc.island!.puzzle
  let nearby = -1
  function directions() {
    if (solved) {
      guide(info.reward, 'Walk down the dock or use × to sail home.')
    } else if (puzzle.kind === 'bay') {
      const count = Math.floor(puzzle.flow)
      guide('Tide garden · ' + count + ' / 6', nearby >= 0 ?
        'Turn the stone to connect the blue stream.' : 'Walk onto a channel. Start at the shell spring, top left.', count / 6)
    } else {
      const clues = ['Walk straight up to the chin.', 'Find the left cheek.', 'Climb to the left ear.', 'Step down to the brow.',
        'Cross to the other brow.', 'Find the right ear.', 'Finish on the right cheek.']
      guide('Sleeping cat · ' + puzzle.count + ' / 7', 'Follow the bright star. ' + clues[puzzle.count], puzzle.count / 7)
    }
  }
  function complete() {
    solved = true
    world.celebrate()
    chime([523, 659, 784, 1047, 1319])
    action.hidden = true
    if (puzzle.kind === 'bay') puzzle.select(-1)
    reward()
    guide(info.reward + '!', (moon ? 'Dusk' : 'Pebble') + ' sent a letter to the inn. Walk down the dock to sail home.')
  }
  function turn() {
    if (nearby < 0 || puzzle.kind !== 'bay' || solved) return
    const previous = puzzle.flow
    const flow = puzzle.turn(nearby)
    sc.player.reach()
    if (flow === channels.length) complete()
    else {
      chime(flow > previous ? [440, 659] : [330])
      directions()
    }
  }
  function update(pos: Point) {
    if (Math.abs(pos.x) < 1 && pos.z > 7.79) {
      leave()
      return true
    }
    const index = islandSpot(id, pos)
    if (solved || index === nearby) return false
    nearby = index
    if (puzzle.kind === 'bay') {
      puzzle.select(index)
      action.hidden = index < 0
      directions()
    } else if (puzzle.step(index)) {
      if (puzzle.count === stars.length) complete()
      else {
        chime([392 + puzzle.count * 64])
        directions()
      }
    }
    return false
  }
  directions()
  world.steerWith(update, turn)
  sc.canvas.setAttribute('aria-label', info.name + '. ' + info.task + '. Move with arrows or drag. Escape sails home.')
  return () => {
    world.steerWith()
    hud.remove()
    sc.player.resetPose()
    world.jump('', jetty, false, zoom)
  }
}
