import { earn } from './world/effects'
import { makePost } from './game/post'
import { makeHud } from './ui/hud'
import { makeWorld, Place } from './world/world'
import { makeScene } from './world/scene'
import { roomNames } from './world/hotel'
import { groundsMap } from './ui/map'
import { icon } from './ui/icons'
import { finds, names } from './world/layout'
import { makeJournal, meter } from './ui/quests'
import { show, sheet, art, button, portrait, card, list, row } from './ui/dialog'
import {
  readGame,
  validSave,
  saveKey,
  acorns,
  level,
  pending,
  complete,
  dress,
  Task,
  today,
  wings,
} from './game/progress'
import { finishStay, foyer, look, mail, outfits, room, rooms, stay, story } from './ui/inn'

async function play() {
  // Load the scene first so a postcard opened in another tab picks up the latest save.
  const scene = await makeScene(document.querySelector('canvas')!, art.keeper)
  const { state, invalid } = readGame()
  const hud = makeHud(document.querySelector('#hud')!, act)
  let nearby: Place | undefined,
    persistent = true,
    day = today(),
    finished = -Infinity
  let audio: AudioContext | undefined
  function chime(notes: number[]) {
    if (!state.sound || !window.AudioContext) return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    for (const [i, pitch] of notes.entries()) {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime + i * 0.096
      osc.frequency.value = pitch
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.exponentialRampToValueAtTime(0.073, t + 0.017)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.59)
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t + 0.6)
    }
  }
  const world = makeWorld(scene, state, {
    notice: hud.notice,
    arrive,
    back: () => act('back'),
    near: (place) => {
      nearby = place
      sync()
    },
  })
  const journal = makeJournal(state, save, finish)
  const post = makePost(state, save)
  const letters = () => wings.filter((w) => state.total >= w.at).length + Number(state.cocoa)
  function sync() {
    const unread = state.mailRead < letters()
    const near = nearby && finds.find((f) => f.id === nearby)
    let name = ''
    if (near && !state.collected.includes(near.id)) name = 'Pick up ' + near.name.toLowerCase()
    else if (nearby && nearby in names) name = names[nearby as keyof typeof names]
    hud.set({
      level: level(state),
      acorns: acorns(state),
      task: pending(state.tasks)[0],
      unread,
      near: name || (nearby ? world.spotLabel(nearby) : ''),
      room: roomNames[scene.room] || '',
      lobby: scene.room === 'lobby',
    })
    world.mail(unread)
  }
  function save() {
    try {
      if (invalid) throw new Error()
      localStorage.setItem(saveKey, JSON.stringify(state))
    } catch {
      if (persistent)
        hud.notice(
          invalid
            ? 'Could not read your save. Playing in temporary mode.'
            : 'This browser cannot save. Export from your profile.',
        )
      persistent = false
    }
    world.refresh()
    sync()
  }
  function resume() {
    if (sheet.open) sheet.close()
    scene.canvas.focus({ preventScroll: true })
  }
  function finish(t?: Task) {
    if (!t || performance.now() - finished < 550 || !complete(state, t)) return
    finished = performance.now()
    resume()
    save()
    world.celebrate()
    const opened = wings.find((w) => w.at === state.total)
    earn(!!opened)
    chime(opened ? [523, 659, 784, 1047, 1319] : [659, 831, 988])
    hud.notice(
      opened
        ? opened.name + ' is open!'
        : state.total === 1
          ? ' +1 acorn · Meet Pip at the inn'
          : state.total === 2
            ? ' +1 acorn · 3 more tasks for the bakery'
            : '+1 acorn · ' + state.total + ' tasks complete',
    )
  }
  function bag() {
    show(
      'bag',
      acorns(state) + ' acorns · ' + state.collected.length + ' / 4 finds',
      'Your bag',
      meter(state) +
        '<p class="small">Collect the four sparkling finds for a picnic with Pip. Choose one to walk to it.</p>' +
        '<div class="grid">' +
        finds
          .map((f) =>
            button(
              'walk:' + f.id,
              icon(f.id) +
                '<strong>' +
                f.name +
                '</strong><small>' +
                (state.collected.includes(f.id) ? 'Collected' : 'Find it →') +
                '</small>',
              'card',
            ),
          )
          .join('') +
        '</div>' +
        row(button('walk:picnic', 'Visit picnic', 'secondary'), button('outfits', 'Outfits', 'primary')),
    )
  }
  function arrive(place: Place) {
    const find = finds.find((f) => f.id === place)
    if (find) {
      if (!state.collected.includes(find.id)) {
        state.collected.push(find.id)
        save()
        world.celebrate()
        chime([494, 740, 988])
        hud.notice(
          state.collected.length === 4
            ? 'Pip is ready for a picnic!'
            : find.name + ' · ' + state.collected.length + ' / 4',
        )
      }
      return
    }
    world.stop()
    switch (place) {
      case 'mail':
        act('mail')
        break
      case 'inn':
        act('visit:lobby')
        break
      case 'bakery':
        if (state.total >= wings[0].at) act('visit:bakery')
        else room(state, wings[0])
        break
      case 'desk':
        if (scene.room === 'attic') stay(state)
        else foyer(state)
        break
      case 'pip':
        stay(state)
        break
      case 'stairs':
        rooms(state)
        break
      case 'souvenir': {
        const wing = wings.find((w) => w.id === scene.room)
        if (wing) room(state, wing, true)
        break
      }
      case 'picnic': {
        const ready = state.collected.length === 4
        show(
          'picnic',
          'Picnic lawn',
          ready ? 'A picnic for two' : 'Pip’s scavenger hunt',
          '<img class="portrait" src="' +
            art.pip +
            '" alt="Pip in his yellow raincoat">' +
            (ready
              ? '<p class="lettering">“One berry for the jam, a daisy for our table, a mushroom for my sketchbook and a shell to hear the sea.”</p><p class="seal">Pip saved you the last strawberry bun.</p>' +
                (state.cocoa ? button('book:0', 'Read with Pip') : button('walk:inn', 'Meet Pip at the inn'))
              : '<p>Follow the sparkles by the orchard, the bakery, the pine trees and the beach. Bring all four treasures back to Pip.</p>' +
                button('bag', 'See finds · ' + state.collected.length + ' / 4')),
        )
        break
      }
      case 'dock':
        show(
          'dock',
          'Shell pier',
          'A note from the boat',
          '<div class="profile">' +
            icon('shell') +
            '<p class="lettering">“Even at the inn, you can hear the tide. Keep a shell by your pillow.”</p></div><p class="seal">Pearl</p>' +
            button('room:baths', 'Seashell Baths · ' + (state.total >= 8 ? 'Open' : '8 tasks')) +
            button('walk:picnic', 'Walk to the picnic lawn', 'secondary wide'),
        )
    }
  }
  function profile() {
    show(
      'profile',
      'Keeper · Level ' + level(state),
      'The Little Acorn Inn',
      '<div class="profile"><img src="' +
        portrait(state.wearing) +
        '" alt="The silver keeper"><p>' +
        state.total +
        ' tasks completed<br>' +
        acorns(state) +
        ' acorns to spend<br>' +
        state.owned.length +
        ' hats collected</p></div>' +
        meter(state) +
        list([
          card('rooms', icon('key'), 'Hotel directory', 'Guests and souvenirs'),
          card('help', icon('explore'), 'How to play', 'Walking, tasks and rewards'),
          card('sound', icon('paw'), 'Sound · ' + (state.sound ? 'On' : 'Off'), 'Tap to switch'),
        ]) +
        '<p class="small">' +
        (persistent
          ? 'Tasks and progress save in this browser.'
          : invalid
            ? 'Your previous save could not be read. It has been preserved. Export before leaving or import a valid save.'
            : 'Storage unavailable. Export before leaving.') +
        '</p>' +
        row(button('export', 'Export save', 'secondary'), button('import', 'Import save', 'secondary')),
    )
  }
  function backup() {
    const a = document.createElement('a')
    a.download = 'Acorn-Inn-save.json'
    const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }))
    a.href = url
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  function restore() {
    const file = document.createElement('input')
    file.type = 'file'
    file.accept = '.json'
    file.onchange = async () => {
      try {
        const f = file.files?.[0]
        if (!f) return
        if (f.size > 5000000) throw new Error()
        const data: unknown = JSON.parse(await f.text())
        if (!validSave(data)) throw new Error()
        show(
          'restore',
          'Saved game',
          'Replace this game?',
          '<p>Import ' +
            data.total +
            ' completed tasks and ' +
            data.owned.length +
            ' hats. This replaces your current quests and progress on this device.</p>' +
            row(button('profile', 'Cancel', 'secondary'), button('confirmImport', 'Import', 'primary')),
        )
        sheet.querySelector<HTMLButtonElement>('[data-do=confirmImport]')!.onclick = () => {
          try {
            localStorage.setItem(saveKey, JSON.stringify(data))
            location.reload()
          } catch {
            show(
              'error',
              'Saved game',
              'Import unavailable',
              '<p>The browser could not write your save. Your current game is unchanged.</p>' +
                button('profile', 'Back'),
            )
          }
        }
      } catch {
        show(
          'error',
          'Saved game',
          'Can’t read that file',
          '<p>Select a JSON save exported from The Little Acorn Inn.</p>' + button('profile', 'Back'),
        )
      }
    }
    file.click()
  }
  function act(command: string) {
    const [name, id] = command.split(':')
    const w = wings.find((item) => item.id === id)
    switch (name) {
      case 'close':
        resume()
        break
      case 'visit':
        if (id === 'lobby' || id === 'attic' || (w && state.total >= w.at)) {
          resume()
          world.visit(id)
          chime([440, 659])
        }
        break
      case 'back':
        resume()
        world.visit(scene.room === 'lobby' ? '' : 'lobby')
        break
      case 'finish':
        finish(pending(state.tasks)[0])
        break
      case 'quests':
        journal()
        break
      case 'map':
        show(
          'map',
          'Tap a destination to walk there',
          'Inn grounds',
          groundsMap(world.position(), state.total >= 5) +
            row(
              button('rooms', 'Hotel directory', 'secondary'),
              button('bag', 'Finds · ' + state.collected.length + '/4', 'primary'),
            ),
        )
        break
      case 'explore':
        world.explore()
        break
      case 'walk':
        resume()
        world.walk(id as Place)
        break
      case 'interact':
        world.interact()
        break
      case 'bag':
        bag()
        break
      case 'mail':
        state.mailRead = letters()
        save()
        mail(state)
        break
      case 'profile':
        profile()
        break
      case 'post':
        post.write()
        break
      case 'receive':
        post.receive()
        break
      case 'export':
        backup()
        break
      case 'import':
        restore()
        break
      case 'sound':
        state.sound = !state.sound
        chime([523, 659, 784])
        save()
        profile()
        break
      case 'help':
        show(
          'help',
          'Your first day',
          'How to play',
          '<p>Tap a path to walk there, or drag to steer. Tap a building or pick a stop on the map. Pinch or scroll to zoom. Explore shows the signs.</p>' +
            '<p>Put a real-life task in Quests. When you finish it, tap the checkmark to earn an acorn. Walk to the inn and tap Pip. Spend two acorns on a lamp and cocoa. Use the stairs to visit the rooms. At five tasks the bakery opens across the bridge.</p>' +
            '<p class="small">Keyboard controls · WASD or arrows to walk, E to interact, + and − to zoom, 0 to reset zoom, Esc to close.</p>' +
            button('walk:inn', 'Walk to the inn'),
        )
        break
      case 'inn':
        foyer(state)
        break
      case 'rooms':
        rooms(state)
        break
      case 'room':
        if (w) room(state, w, scene.room === w.id)
        break
      case 'outfits':
        outfits(state)
        break
      case 'look':
        if (w) look(state, w)
        break
      case 'wear':
        if (w && dress(state, w)) {
          save()
          resume()
          world.celebrate()
          chime([784, 988, 1175])
          hud.notice(state.wearing ? w.hat : 'Back to your scarf')
        }
        break
      case 'stay':
        stay(state)
        break
      case 'lamp':
        if ((id === 'gold' || id === 'rose') && !state.lamp && acorns(state) > 0) {
          state.lamp = id
          if (scene.room !== 'attic') world.visit('attic')
          save()
          chime([587, 740])
          stay(state)
        }
        break
      case 'cocoa':
        if (state.lamp && !state.cocoa && acorns(state) > 0) {
          state.cocoa = true
          save()
          chime([523, 659, 784, 1047])
          finishStay(state)
        }
        break
      case 'book':
        story(+id)
        break
    }
    if (sheet.open) world.stop()
  }
  sheet.addEventListener('click', (event) => {
    const b = (event.target as Element).closest<HTMLButtonElement>('button')
    if (b?.dataset.go) act('walk:' + b.dataset.go)
    else if (b?.dataset.do) act(b.dataset.do)
  })
  window.addEventListener('storage', (event) => {
    if (event.key !== saveKey || !event.newValue) return
    const latest = readGame()
    if (latest.invalid) return
    Object.assign(state, latest.state)
    world.stop()
    world.refresh()
    sync()
    if (sheet.open) sheet.close()
    hud.notice('Progress updated in another tab')
  })
  function checkDay() {
    if (day === today()) return
    day = today()
    sync()
    if (
      sheet.open &&
      sheet.dataset.panel === 'quests' &&
      !sheet.querySelector<HTMLInputElement>('[name=task]')?.value
    )
      journal()
  }
  document.addEventListener('visibilitychange', checkDay)
  setInterval(checkDay, 30000)
  save()
  document.getElementById('splash')!.remove()
}
play().catch((error) => {
  console.error(error)
  document.querySelector('#splash p')!.textContent =
    'The garden could not open. Use a browser with WebGL 2 and hardware acceleration, then reload.'
})
