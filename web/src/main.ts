import { giftNote } from './game/gifts'
import { earn } from './world/effects'
import { controls, makeHud } from './ui/hud'
import { welcome, letter, firstQuest, arrival } from './ui/intro'
import { makeWorld, Place } from './world/world'
import { makeScene } from './world/scene'
import { roomNames } from './world/hotel'
import { groundsMap, meadowMap } from './ui/map'
import { advanceMeadow, hasDone, meadowOpens, meadowRestored, meadowStep } from './game/meadow'
import { firstBatch, lockedTrail, meadowVisit, pickBerries, recipe, trailCard, trailHint } from './ui/meadow'
import { icon } from './ui/icons'
import { names, type Point } from './world/layout'
import { makeJournal, meter } from './ui/quests'
import { show, sheet, art, button, portrait, card, list, row } from './ui/dialog'
import {
  readGame,
  fableSettled,
  saveKey,
  acorns,
  level,
  pending,
  complete,
  dress,
  type Save,
  Task,
  today,
  wardrobe,
  wings,
} from './game/progress'
import { foyer, lockedRoom, look, meet, outfits, rooms, stay, story } from './ui/inn'

async function play() {
  const scene = await makeScene(document.querySelector('canvas')!, art.keeper, art.residents)
  const { state, invalid, firstVisit } = readGame()
  for (const src of [art.cocoa, art.berrycocoa]) {
    const image = new Image()
    image.fetchPriority = 'low'
    image.src = src
  }
  const hud = makeHud(document.querySelector('#hud')!, act)
  let nearby: Place | undefined,
    previewOutfit: string | undefined,
    shortcuts = true,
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
    shortcuts: () => shortcuts,
    menu: act,
    notice: hud.notice,
    labels: hud.labels,
    arrive,
    back: () => act('back'),
    near: (place) => {
      nearby = place
      sync()
    },
  })
  const journal = makeJournal(state, save, finish)
  let original: { state: Save; location: ReturnType<typeof world.location> } | undefined
  function sync() {
    scene.player.dress(previewOutfit ?? state.wearing)
    const name = nearby && nearby in names ? names[nearby as keyof typeof names] : ''
    const room = scene.room === 'meadow' ? names.meadow : roomNames[scene.room] || ''
    scene.canvas.setAttribute(
      'aria-label',
      (room || 'Inn grounds') + '. Tap to walk or use the arrow keys.' +
        (shortcuts ? ' Press E to interact and ? for controls.' : ' Tab to the nearby action to interact.'),
    )
    hud.set({
      level: level(state),
      acorns: acorns(state),
      task: pending(state.tasks)[0],
      near: name || (nearby ? world.spotLabel(nearby) : ''),
      guide: scene.room === 'meadow' && !meadowRestored(state) ? trailHint(state) : '',
      room,
      shortcuts,
    })
  }
  function save() {
    if (!original) persist()
    world.refresh()
    sync()
  }
  function persist() {
    try {
      if (invalid) throw new Error()
      localStorage.setItem(saveKey, JSON.stringify(state))
    } catch {
      if (persistent)
        hud.notice(
          invalid
            ? 'Could not read your save. Playing in temporary mode.'
            : 'Storage unavailable. Playing in temporary mode.',
        )
      persistent = false
    }
  }
  function resume() {
    if (sheet.open) sheet.close()
    scene.canvas.focus({ preventScroll: true })
  }
  function start(title?: string) {
    if (title) state.tasks = [{ title, daily: false }]
    resume()
    save()
  }
  function finish(t?: Task) {
    if (!t || performance.now() - finished < 550 || !complete(state, t)) return
    finished = performance.now()
    resume()
    save()
    if (state.total === 1) {
      world.stop()
      chime([523, 659, 784, 1047, 1319])
      arrival()
      return
    }
    world.celebrate()
    const opened = wings.find((w) => w.at === state.total)
    const step = meadowStep(state)
    const ready = step?.at === state.total
    earn(!!opened || ready)
    chime(opened || ready ? [523, 659, 784, 1047, 1319] : [659, 831, 988])
    if (state.total === meadowOpens) hud.notice('Strawberry Meadow is open! Find it on the map.')
    else if (ready) hud.notice('+1 acorn · ' + step.name)
    else if (opened) hud.notice(opened.name + ' is open! ' + giftNote(opened.id))
    else if (state.total === 2) hud.notice('+1 acorn · Fable’s attic is lit! Read his story with him.')
    else hud.notice('+1 acorn · ' + state.total + ' tasks complete')
  }
  function arrive(place: Place) {
    world.stop()
    switch (place) {
      case 'exit':
        act('back')
        break
      case 'inn':
        act('visit:lobby')
        break
      case 'bakery':
        if (state.total >= wings[0].at) {
          act('visit:bakery')
          if (meadowStep(state)?.id === 'bake') world.walk('resident')
        } else lockedRoom(state, wings[0])
        break
      case 'meadow':
        if (state.total < meadowOpens) lockedTrail(state)
        else {
          world.visit('meadow')
          chime([440, 659, 880])
          hud.notice('Strawberry Meadow')
        }
        break
      case 'home':
        act('back')
        break
      case 'pip':
      case 'greenhouse':
      case 'windmill':
      case 'pond':
      case 'patch':
        meadowVisit(state, place)
        break
      case 'desk':
        if (scene.room === 'attic') stay(state)
        else foyer(state)
        break
      case 'fable':
        stay(state)
        break
      case 'stairs':
        rooms(state)
        break
      case 'resident': {
        const host = scene.room ? wings.find((w) => w.id === scene.room) : world.resident()
        if (scene.room === 'bakery' && meadowStep(state)?.id === 'bake') meadowVisit(state, 'bakery')
        else if (host) meet(host, state)
        break
      }
      case 'souvenir': {
        const wing = wings.find((w) => w.id === scene.room)
        if (wing) act('look:' + wing.id)
        break
      }
      case 'picnic':
        show(
          'picnic',
          'Picnic lawn',
          meadowRestored(state) ? 'Paw buns on the lawn' : fableSettled(state) ? 'A picnic for two' : 'A quiet spot',
          fableSettled(state)
            ? '<img class="portrait" src="' + art.fable + '" alt="Fable"><p class="lettering">“I saved you a seat. Shall we read my story together?”</p>' +
              button('book:0', 'Read with Fable') + (meadowRestored(state) ? button('recipe:0', 'Maple’s recipe book', 'secondary wide') : '')
            : '<p>After two real-life tasks, Fable will bring his new book to the picnic lawn.</p>' + meter(state) + button('quests', 'Open quests'),
        )
        break
    }
  }
  function profile() {
    const balance = acorns(state)
    show(
      'profile',
      'Keeper · Level ' + level(state),
      'The Little Acorn Inn',
      '<div class="profile"><img src="' +
        portrait(state.wearing) +
        '" alt="The silver keeper"><p>' +
        state.total +
        ' tasks completed<br>' +
        balance +
        (balance === 1 ? ' acorn' : ' acorns') +
        ' to spend<br>' +
        state.owned.length +
        ' looks collected</p></div>' +
        meter(state) +
        list([
          trailCard(state),
          card('rooms', icon('key'), 'Hotel directory', 'Guests and souvenirs'),
          card('help', icon('labels'), 'How to play', 'Walking, tasks and rewards'),
          card('sound', icon('paw'), 'Sound · ' + (state.sound ? 'On' : 'Off'), 'Tap to switch'),
        ]) +
        (original ? '<p class="small">Preview only. Changes won’t be saved.</p>' : saveStatus()),
    )
  }
  function saveStatus() {
    const status = persistent
      ? 'Tasks and progress save in this browser.'
      : invalid
        ? 'Your previous save could not be read. It is unchanged. New progress won’t be saved.'
        : 'Storage unavailable. Progress will be lost on reload.'
    return '<p class="small">' + status + '</p>'
  }
  function finishStep(id: string) {
    const step = meadowStep(state)
    if (!step || !advanceMeadow(state, id)) return
    resume()
    save()
    world.celebrate()
    chime([523, 659, 784, 988])
    if (meadowRestored(state)) firstBatch()
    else hud.notice(step.notice)
  }
  function act(command: string) {
    const [name, id] = command.split(':')
    const w = wings.find((item) => item.id === id)
    const outfit = wardrobe.find((item) => item.id === id)
    switch (name) {
      case 'letter':
        letter()
        break
      case 'first-quest':
        firstQuest(start)
        break
      case 'skip':
        start()
        break
      case 'close':
        sheet.close()
        break
      case 'visit':
        if (id === 'lobby' || (id === 'attic' && fableSettled(state)) || (w && state.total >= w.at)) {
          resume()
          world.visit(id)
          chime([440, 659])
        }
        break
      case 'back':
        resume()
        world.exit()
        break
      case 'finish':
        finish(pending(state.tasks)[0])
        break
      case 'quests':
        journal()
        break
      case 'guide': {
        const step = meadowStep(state)
        if (!step) recipe(0)
        else if (state.total < meadowOpens) lockedTrail(state)
        else if (step.place === 'bakery') act(scene.room === 'bakery' ? 'walk:resident' : 'walk:bakery')
        else if (scene.room !== 'meadow') act('walk:meadow')
        else if (state.total < step.at && !sheet.open) journal()
        else act('walk:' + step.place)
        break
      }
      case 'step': {
        const step = meadowStep(state)
        if (!step || id !== step.id || state.total < step.at) break
        if (step.place === 'bakery' ? scene.room !== 'bakery' || nearby !== 'resident' :
          scene.room !== 'meadow' || nearby !== step.place) break
        if (id === 'pick') pickBerries(() => finishStep(id))
        else finishStep(id)
        break
      }
      case 'pick':
        if (hasDone(state, 'pick')) pickBerries(() => {
          resume()
          world.celebrate()
          chime([659, 784, 988])
          hud.notice('A basket of berries for Pip!')
        })
        break
      case 'recipe':
        if (meadowRestored(state)) recipe(+id)
        break
      case 'map':
        if (scene.room === 'meadow') {
          show('map', 'Tap a destination to walk there', names.meadow,
            meadowMap(world.position(), state) + row(button('back', 'Inn grounds', 'secondary'), button('guide', trailHint(state), 'primary')))
          break
        }
        show(
          'map',
          'Tap a destination to walk there',
          'Inn grounds',
          groundsMap(world.position(), state.total) +
            row(
              button('rooms', 'Hotel directory', 'secondary'),
              button('quests', 'Open quests', 'primary'),
            ),
        )
        break
      case 'labels':
        world.toggleLabels()
        break
      case 'walk':
        resume()
        world.walk(id as Place)
        break
      case 'interact':
        world.interact()
        break
      case 'profile':
        profile()
        break
      case 'sound':
        state.sound = !state.sound
        chime([523, 659, 784])
        save()
        profile()
        break
      case 'help': {
        show(
          'help',
          'How to play',
          'Controls',
          controls(shortcuts) + button('close', 'Back to the game'),
        )
        const toggle = sheet.querySelector<HTMLInputElement>('[name=shortcuts]')!
        toggle.onchange = () => {
          shortcuts = toggle.checked
          sync()
        }
        break
      }
      case 'inn':
        foyer(state)
        break
      case 'rooms':
        rooms(state)
        break
      case 'room':
        if (w) lockedRoom(state, w)
        break
      case 'wallet':
      case 'outfits':
        outfits(state)
        break
      case 'look':
        if (outfit) look(state, outfit)
        break
      case 'wear':
        if (outfit && dress(state, outfit)) {
          previewOutfit = undefined
          save()
          resume()
          world.celebrate()
          chime([784, 988, 1175])
          hud.notice(state.wearing ? outfit.name : 'Back to your scarf')
        }
        break
      case 'stay':
        stay(state)
        break
      case 'lamp':
        if ((id === 'gold' || id === 'rose') && fableSettled(state)) {
          state.lamp = id
          if (scene.room !== 'attic') world.visit('attic')
          save()
          chime([587, 740])
          stay(state)
        }
        break
      case 'book':
        story(+id)
        break
    }
    if (sheet.open) world.stop()
  }
  sheet.addEventListener('cancel', event => {
    if (sheet.querySelector('[data-do=skip]')) {
      event.preventDefault()
      start()
    }
  })
  sheet.addEventListener('click', (event) => {
    const b = (event.target as Element).closest<HTMLButtonElement>('button')
    if (b?.dataset.go) act('walk:' + b.dataset.go)
    else if (b?.dataset.do) act(b.dataset.do)
  })
  window.addEventListener('storage', (event) => {
    if (event.key !== saveKey) return
    if (event.newValue === null) {
      location.reload()
      return
    }
    const latest = readGame()
    if (latest.invalid) return
    if (original) {
      original.state = latest.state
      return
    }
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
  if (firstVisit) {
    sync()
    welcome()
  } else save()
  document.getElementById('splash')!.remove()
  function beginPreview() {
    original ??= { state: structuredClone(state), location: world.location() }
  }
  return {
    stop: world.stop,
    tryOn(id: string) {
      beginPreview()
      previewOutfit = id
      scene.player.dress(id)
    },
    explore(sample: Save, room: string, at?: Point, zoom = 1) {
      beginPreview()
      previewOutfit = undefined
      Object.assign(state, sample)
      world.jump(room, at, false, zoom)
      sync()
    },
    endPreview() {
      if (!original) return
      const { room, at, labels, zoom } = original.location
      Object.assign(state, original.state)
      original = undefined
      previewOutfit = undefined
      world.jump(room, at, labels, zoom)
      sync()
    },
  }
}
export const game = play().catch((error) => {
  console.error(error)
  document.querySelector('#splash p')!.textContent =
    'The garden could not open. Use a browser with WebGL 2 and hardware acceleration, then reload.'
})
