import { collect } from '../game/album'
import { game } from '../main'
import { saveKey, startingGame, wardrobe, wings, type Save } from '../game/progress'
import { harvestAt, meadowOpens, meadowSteps } from '../game/meadow'
import { jetty } from '../world/treasures'
import { bridge, point, start, stops, type Point } from '../world/layout'
import { art, portrait, row, sheet, show } from './dialog'
import { icon } from './icons'
import { story } from './inn'

type Preview = {
  name: string
  detail: string
  image: string
  run: () => void
}

const player = await game
if (player) {
  const all = () => ({
    ...startingGame(), total: harvestAt, meadow: meadowSteps.length, owned: wardrobe.map(item => item.id),
  })
  const meadowTrip: Preview = {
    name: 'Strawberry Meadow', detail: 'Play the whole story', image: art.pip,
    run: () => player.explore({ ...startingGame(), total: harvestAt }, 'meadow'),
  }
  const harvest: Preview = {
    name: 'Harvest day', detail: 'Restored meadow', image: portrait('berry'),
    run: () => player.explore({ ...all(), wearing: 'berry' }, 'meadow'),
  }
  const islandTrip = (place: 'guest' | 'pier') => {
    const sample = all()
    collect(sample.album, 'shell')
    collect(sample.album, 'bottle')
    sample.album.friends = { shell: 1, bottle: 0 }
    if (place === 'guest') {
      sample.album.solved.push('bay', 'isle')
      player.explore(sample, 'guest')
    } else player.explore(sample, '', jetty)
  }
  const visit = (room: string, total: number, lamp: Save['lamp'] = 'gold') =>
    () => player.explore({ ...startingGame(), total, lamp }, room)
  const outside = (name: string, image: string, total: number, at: Point): Preview => ({
    name, image, detail: total + ' tasks',
    run: () => player.explore({ ...startingGame(), total }, '', at, total ? 1.55 : 1),
  })
  const rewards: Record<string, [string, Point]> = {
    bakery: ['Bakery stall', stops.bakery],
    baths: ['Pearl lanterns', point(3.35, 12)],
    hollow: ['Mushroom lamps', point(-1.4, 6.96)],
    tea: ['Blossom bridge', point(bridge.x - 1.8, bridge.z)],
    snow: ['Fig’s snowman', point(8.25, -1.9)],
    moon: ['Telescope', point(1.35, 9.6)],
  }
  const storybook: Preview = {
    name: 'Two Little Lights', detail: 'Fable · 2 tasks', image: art.star,
    run: () => {
      player.explore({ ...startingGame(), total: 2 }, 'attic')
      story(0)
    },
  }
  const groups: Record<string, Preview[]> = {
    Rooms: [
      { name: 'First morning', detail: '0 tasks', image: art.lobby, run: visit('lobby', 0) },
      { name: 'Guest room', detail: 'Three letters', image: art.lobby, run: () => islandTrip('guest') },
      { name: 'Fable arrives', detail: '1 task', image: art.fable, run: visit('lobby', 1) },
      { name: 'Fable’s attic', detail: '2 tasks', image: art.cocoa, run: visit('attic', 2) },
      ...wings.map(w => ({
        name: w.name, detail: w.at + ' tasks · ' + w.host, image: art[w.id], run: visit(w.id, w.at),
      })),
    ],
    Grounds: [
      meadowTrip,
      { name: 'Island ferry', detail: 'Both charts', image: art.baths, run: () => islandTrip('pier') },
      outside('Meadow trail', art.pip, meadowOpens, stops.meadow),
      harvest,
      outside('First morning', art.lobby, 0, start),
      outside('Picnic with Fable', art.fable, 2, stops.picnic),
      ...wings.map(w => {
        const [name, at] = rewards[w.id]
        return outside(name, art[w.id], w.at, at)
      }),
    ],
    Story: [
      storybook,
      { name: 'Acorn lamp', detail: '2 tasks · Attic', image: art.cocoa, run: visit('attic', 2) },
      { name: 'Strawberry lamp', detail: '2 tasks · Attic', image: art.berrycocoa, run: visit('attic', 2, 'rose') },
    ],
    Outfits: [
      ...wardrobe.map(item => ({
        name: item.name, detail: item.at + ' tasks', image: portrait(item.id), run: () => player.tryOn(item.id),
      })),
      { name: 'Scarf only', detail: 'Starting look', image: portrait(''), run: () => player.tryOn('') },
    ],
  }
  const freePlay: Preview = {
    name: 'All unlocked', detail: 'All rooms and looks', image: art.lobby,
    run: () => player.explore(all(), 'lobby'),
  }
  const menu = document.createElement('div')
  menu.className = 'dev-menu'
  menu.innerHTML = `
    <button class="biscuit" aria-label="Dev menu">${icon('key')} Dev</button>
    <div class="biscuit" role="group" aria-label="Preview" hidden>
      <button aria-label="Previous preview">‹</button>
      <button class="dev-picker" title="Open Dev menu">
        <img alt=""><span aria-live="polite"><small></small><strong></strong></span>
      </button>
      <button aria-label="Next preview">›</button>
      <button aria-label="End preview">${icon('close')}</button>
    </div>`
  document.querySelector('#hud')!.append(menu)
  const [launch, prev, picker, next, close] = menu.querySelectorAll('button')
  const bar = menu.querySelector<HTMLElement>('[role=group]')!
  let current = freePlay
  let activeGroup = 'Rooms'
  const select = (item: Preview, group: string) => {
    if (sheet.open) sheet.close()
    current = item
    activeGroup = group
    launch.hidden = true
    bar.hidden = false
    picker.querySelector('img')!.src = item.image
    picker.querySelector('small')!.textContent = 'Preview · ' + (item === freePlay ? 'Dev' : group) + ' ▾'
    picker.querySelector('strong')!.textContent = item.name
    item.run()
    if (!sheet.open && !bar.contains(document.activeElement)) picker.focus()
  }
  const open = (category: string) => {
    player.stop()
    const items = groups[category]
    show('dev', 'Dev menu · Previews won’t save', 'Explore unlocks',
      `<button class="primary wide" data-meadow>${icon('berry')} Play Strawberry Meadow</button>
      <button class="secondary wide" data-all>Play fully unlocked</button>
      <div class="dev-tabs">${Object.keys(groups).map(name =>
        `<button aria-pressed="${name === category}" data-category="${name}">${name}</button>`
      ).join('')}</div>
      <div class="grid">${items.map((item, i) =>
        `<button class="card" data-preview="${i}">
          <img alt="" src="${item.image}"><strong>${item.name}</strong><small>${item.detail}</small>
        </button>`
      ).join('')}</div>
      <button class="secondary wide danger" data-restart>Restart progress</button>`,
      sheet.open ? `[data-category="${category}"]` : undefined)
    sheet.querySelector<HTMLButtonElement>('[data-restart]')!.onclick = () => {
      show('restart', 'Dev menu · Saved game', 'Restart progress?',
        '<p>This permanently resets your saved quests, rewards and settings in this browser, even during a preview.</p>' +
        '<p class="error" role="alert"></p>' +
        row('<button class="primary" data-cancel>Cancel</button>',
          '<button class="secondary danger" data-confirm>Restart progress</button>'),
        '[data-cancel]')
      sheet.querySelector<HTMLButtonElement>('[data-cancel]')!.onclick = () => open(category)
      sheet.querySelector<HTMLButtonElement>('[data-confirm]')!.onclick = () => {
        try {
          localStorage.removeItem(saveKey)
        } catch {
          sheet.querySelector('.error')!.textContent = 'Could not restart. Check browser storage permissions.'
          return
        }
        location.replace(location.pathname)
      }
    }
    sheet.querySelector<HTMLButtonElement>('[data-all]')!.onclick = () => select(freePlay, 'Rooms')
    sheet.querySelector<HTMLButtonElement>('[data-meadow]')!.onclick = () => select(meadowTrip, 'Grounds')
    sheet.querySelectorAll<HTMLButtonElement>('[data-category]').forEach(button => {
      button.onclick = () => open(button.dataset.category!)
    })
    sheet.querySelectorAll<HTMLButtonElement>('[data-preview]').forEach((button, i) => {
      button.onclick = () => select(items[i], category)
    })
  }
  launch.onclick = picker.onclick = () => open(activeGroup)
  const cycle = (step: number) => {
    const sequence = groups[activeGroup]
    const index = current === freePlay && step < 0 ? 0 : sequence.indexOf(current)
    select(sequence[(index + step + sequence.length) % sequence.length], activeGroup)
  }
  prev.onclick = () => cycle(-1)
  next.onclick = () => cycle(1)
  close.onclick = () => {
    if (location.search === '?play=meadow') {
      location.replace(location.pathname)
      return
    }
    player.endPreview()
    bar.hidden = true
    launch.hidden = false
    launch.focus()
  }
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || bar.hidden || sheet.open || player.onActivity) return
    event.stopImmediatePropagation()
    close.click()
  }, true)
  if (location.search === '?play=meadow') select(meadowTrip, 'Grounds')
}
