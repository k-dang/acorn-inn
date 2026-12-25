import { approaches, jetty } from './treasures'
import { finds, findIds, routineFor, furniture, furnishings, islandIds, type Find, type Furnishing, type Island } from '../game/album'
import { islandWalkable } from './island-layout'
import type { Grounds } from './scene'
import { makeStroll } from './stroll'
import { makeNavigation, moveBy, followPath } from './navigation'
import { icon } from '../ui/icons'
import { floor, roomSpots, type Visit } from './hotel'
import { type Save, wings, fableSettled, type Wing } from '../game/progress'
import { meadowOpens, meadowStep } from '../game/meadow'
import { can, meadowEntry, meadowPlaces, meadowWalkable, type MeadowPlace } from './meadow-layout'
import {
  bakery,
  clamp,
  distance,
  ground,
  inn,
  meadowGate,
  names,
  point,
  roomExit,
  runnerHalfWidth,
  smooth,
  start,
  stops,
  type Point,
  type Stop,
} from './layout'

export type Place = Stop | MeadowPlace | Visit | Find | Island | 'jetty' | 'exit'
type Steering = (position: Point, input: Point, dt: number) => boolean
type Hooks = {
  shortcuts: () => boolean
  menu: (action: 'help' | 'labels') => void
  labels: (visible: boolean) => void
  near: (place?: Place) => void
  arrive: (place: Place) => void
  notice: (message: string) => void
  back: () => void
}
const stationArt: Record<Stop, { center: Point; height: number; width: number; icon: string }> = {
  inn: { center: inn, height: 2.7, width: 3.1, icon: 'key' },
  bakery: { center: bakery, height: 1.9, width: 2.47, icon: 'berry' },
  picnic: { center: point(2, 6.3), height: 0.22, width: 1.8, icon: 'bag' },
  dock: { center: point(3.35, 12.7), height: 0, width: 1.44, icon: 'shell' },
  meadow: { center: meadowGate, height: 1.28, width: 1.23, icon: 'berry' },
}
const places = Object.keys(stops) as Stop[]
const meadowStops = Object.keys(meadowPlaces) as MeadowPlace[]
const interactiveStops = places.filter((place) => place !== 'dock')
const walkKeys = ['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown']
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const speed = 4.7
const roomEntry = point(0, 2.35)
const atExit = (p: Point) => Math.abs(p.x) <= runnerHalfWidth && p.z >= roomExit.z - 0.65

export function makeWorld(sc: Grounds, state: Save, hooks: Hooks) {
  const { canvas } = sc
  const markers = document.getElementById('markers')!
  const sheet = document.querySelector('dialog')!
  const route = makeNavigation()
  let direct: Steering | undefined
  let use: (() => void) | undefined
  let facing: number | undefined
  let meadowRoute: ReturnType<typeof makeNavigation> | undefined
  const keys = new Set<string>()
  const pointers = new Map<number, Point>()
  let pos = { ...start },
    yaw = 0,
    path: Point[] = [],
    destination: Place | (() => void) | undefined
  let insideSigns: ReturnType<typeof signsForRoom> = []
  let near: Place | undefined,
    showSigns = false
  let drag: Point | undefined,
    origin: Point | undefined,
    pinch = 0
  let now = 0,
    last = 0,
    lastMove = 0
  let open = state.total >= wings[0].at
  let revealAt = 0
  sc.shop.setOpen(open)

  function setSigns(visible: boolean) {
    if (showSigns === visible) return
    showSigns = visible
    hooks.labels(visible)
  }
  function label(className: string, html: string, go?: Place, title?: string) {
    const el = document.createElement(go ? 'button' : 'span')
    el.className = className
    el.hidden = true
    el.innerHTML = html
    if (go) {
      el.dataset.place = go
      el.setAttribute('aria-label', title!)
      el.addEventListener('click', () => walk(go))
    }
    markers.append(el)
    return el
  }
  const signs = [...places, ...meadowStops].map((place) => {
    const meadow = place in meadowPlaces
    const art = meadow ? meadowPlaces[place as MeadowPlace] : stationArt[place as Stop]
    const name = meadow ? meadowPlaces[place as MeadowPlace].name : names[place as Stop]
    const short = place === 'bakery' ? 'Bakery' : place === 'meadow' ? 'Meadow' : name
    return {
      place,
      meadow,
      art,
      el: label('place', icon(art.icon) + short, place, name),
    }
  })
  function signsForRoom(spots: ReturnType<typeof roomSpots>) {
    return spots.map((spot) => ({
      ...spot,
      el: label('place indoor', icon(spot.icon) + spot.name, spot.id, spot.name),
    }))
  }
  const goal = label('goal', '')
  const pad = label('pad', '<i></i>')
  let visitor: Wing | undefined
  let visitorSign: HTMLElement | undefined
  let unlocked = 0
  const stroll = makeStroll(sc, route)
  function updateVisitor(rotate = false, join?: Wing) {
    const hosts = wings.filter((wing) => state.total >= wing.at)
    if (!rotate && !join && unlocked === hosts.length) return
    const next = join ?? (rotate && visitor && unlocked === hosts.length
      ? hosts[(hosts.indexOf(visitor) + 1) % hosts.length]
      : hosts.at(-1))
    unlocked = hosts.length
    if (visitor === next && !join) return
    visitor = next
    sc.showVisitor(visitor)
    if (visitor) stroll.start(routineFor(visitor.id)!, join ? pos : undefined)
    visitorSign?.remove()
    visitorSign = visitor ? label('place', icon('paw') + visitor.host, 'resident', visitor.host) : undefined
  }

  function locate(el: HTMLElement, p: Point, y: number) {
    const { x, z } = sc.project(p, y)
    el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(z) + 'px) translate(-50%,-50%)'
  }
  function groundsPosition() {
    if (!sc.room) return pos
    if (sc.room === 'meadow') return stops.meadow
    return sc.room === 'bakery' ? stops.bakery : stops.inn
  }
  const exitsOutside = () => sc.room === 'lobby' || sc.room === 'bakery' || sc.room === 'meadow'
  function visit(id: string, at?: Point) {
    stop()
    if (!id && sc.room) updateVisitor(true)
    hooks.notice('')
    if (!id && revealAt) revealAt = now + 0.08
    for (const sign of insideSigns) sign.el.remove()
    const meadow = id === 'meadow'
    if (meadow) meadowRoute ??= makeNavigation(meadowWalkable, meadowEntry)
    const indoor = !!id && !meadow && !islandIds.some(key => key === id)
    insideSigns = indoor ? signsForRoom(roomSpots(id, state)) : []
    setSigns(indoor)
    pos = at ?? (meadow ? meadowEntry : id ? roomEntry : groundsPosition())
    near = undefined
    sc.enter(id, state)
    sc.position(pos)
    yaw = 0
    lastMove = 0
    sc.player.update(now, 0.32, 0, 0)
    sc.frame(pos, 1)
    hooks.near()
    dirty = true
    if (!reduced.matches)
      canvas.animate([{ opacity: 0.46 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' })
  }
  function refresh() {
    if (sc.room === 'meadow' && state.total < meadowOpens) visit('')
    const locked = wings.some((w) => w.id === sc.room && w.at > state.total)
    if (locked || (sc.room === 'attic' && !fableSettled(state))) visit('lobby')
    const spots = sc.indoors ? roomSpots(sc.room, state) : []
    if (spots.length !== insideSigns.length || spots.some((spot, i) => spot.name !== insideSigns[i].name)) {
      for (const sign of insideSigns) sign.el.remove()
      insideSigns = signsForRoom(spots)
    }
    sc.furnish(state, !!direct)
    sc.gifts.restore(state.total)
    sc.fable.root.visible = fableSettled(state)
    if (!sc.room) updateVisitor()
    if (state.total < wings[0].at && open) {
      open = false
      revealAt = 0
      sc.shop.setOpen(false)
    }
    if (state.total >= wings[0].at && !open) {
      open = true
      revealAt = now + 0.08
    }
  }
  refresh()
  function nearby() {
    let found: Place | undefined
    if (sc.room === 'meadow') found = meadowStops.find(id => distance(pos, meadowPlaces[id].at) < 1.4)
    else if (sc.room && atExit(pos)) found = 'exit'
    else if (sc.room) found = insideSigns.find((spot) => distance(spot.at, pos) < 1.08)?.id
    else {
      found = interactiveStops.find((p) => distance(pos, stops[p]) < (p === 'picnic' ? 1.79 : 1.37))
      if (!found && visitor && distance(pos, stroll.at) < 1.1) found = 'resident'
      found ??= findIds.find(id => id === 'apple' ? !!sc.treasures.nearTree(pos)
        : distance(pos, approaches[id]) < (id === 'butterfly' ? 1.65 : 1.36))
      if (!found && distance(pos, jetty) < 1.19) found = 'jetty'
      if (!found && visitor && distance(pos, stroll.at) < 2) found = 'resident'
    }
    if (found !== near) {
      near = found
      hooks.near(near)
    }
  }
  function overlays() {
    if (visitorSign) {
      visitorSign.hidden = !!sc.room || !showSigns
      if (!visitorSign.hidden) locate(visitorSign, stroll.at, 2.72)
    }
    const step = meadowStep(state)
    for (const { el, art, place, meadow } of signs) {
      const objective = step && step.at <= state.total &&
        (step.place === place || (place === 'home' && step.place === 'bakery'))
      el.hidden = sc.indoors || meadow !== (sc.room === 'meadow') || (!showSigns && !objective)
      if (el.hidden) continue
      el.classList.toggle('objective', !!objective)
      if (!meadow && !objective) {
        locate(el, art.center, art.height + 0.29)
        continue
      }
      const p = sc.project(art.center, art.height + (place === 'pip' ? 1.25 : 0.83))
      const half = el.offsetWidth / 2 + 5
      const x = clamp(p.x, half, canvas.clientWidth - half)
      el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(p.z - 20) + 'px) translate(-50%,-50%)'
    }
    for (const { el, prop, height } of insideSigns) {
      el.hidden = !showSigns
      if (showSigns) {
        const p = sc.project(prop, height)
        const half = el.offsetWidth * 0.5 + 6
        const x = clamp(p.x, half, canvas.clientWidth - half)
        el.style.transform =
          'translate(' + Math.round(x) + 'px,' + Math.round(p.z) + 'px) translate(-50%,-50%)'
      }
    }
    goal.hidden = !path.length
    if (path.length) {
      const p = path.at(-1)!
      locate(goal, p, sc.room ? 0.105 : ground(p.x, p.z) + 0.05)
    }
    pad.hidden = !drag
    if (drag && origin) {
      pad.style.transform = 'translate(' + origin.x + 'px,' + origin.z + 'px) translate(-50%,-50%)'
      ;(pad.firstElementChild as HTMLElement).style.transform =
        'translate(' + drag.x * 27 + 'px,' + drag.z * 27 + 'px)'
    }
  }
  function stop() {
    path = []
    destination = undefined
    keys.clear()
    pointers.clear()
    drag = origin = undefined
  }
  function exitRoom(then?: () => void) {
    if (!sc.room) return
    stop()
    const leave = () => {
      visit(exitsOutside() ? '' : 'lobby')
      then?.()
    }
    if (near === 'exit' || near === 'home') return leave()
    path = sc.room === 'meadow' ? meadowRoute!(pos, meadowPlaces.home.at) : [roomExit]
    destination = leave
    canvas.focus({ preventScroll: true })
  }
  function onGrounds(action: () => void) {
    if (!sc.room) action()
    else exitRoom(() => onGrounds(action))
  }
  function walk(place: Place) {
    stop()
    if (sc.room === 'lobby' && place === 'inn') return walk('stairs')
    if (sc.room === 'bakery' && place === 'bakery') return walk('resident')
    const station = insideSigns.find((s) => s.id === place)
    if (station) path = [station.at]
    else if (place in meadowPlaces) {
      if (sc.room !== 'meadow') return
      setSigns(false)
      path = meadowRoute!(pos, meadowPlaces[place as MeadowPlace].at)
    } else {
      if (sc.room) return onGrounds(() => walk(place))
      setSigns(false)
      const at = place === 'resident' && visitor ? stroll.at :
        islandIds.some(id => id === place) ? jetty : stops[place as Stop]
      if (!at) return
      path = route(pos, at)
      if (place === 'resident') {
        const from = path.at(-2) ?? pos
        const d = distance(from, at)
        if (d > 1) path[path.length - 1] = point(at.x + (from.x - at.x) / d, at.z + (from.z - at.z) / d)
        else path.pop()
        if (!path.length) return hooks.arrive(place)
      }
    }
    destination = place
    canvas.focus({ preventScroll: true })
  }
  function tap(p: Point) {
    if (sc.indoors) {
      const at = sc.pick(p.x, p.z)
      const spot = insideSigns.find((s) => Math.abs(s.prop.x - at.x) < s.width && at.z < 0.17)
      if (spot) walk(spot.id)
      else {
        path = [atExit(at) ? roomExit : floor(at)]
        destination = undefined
      }
      return
    }
    if (!sc.room && sc.fable.root.visible && distance(p, sc.project(sc.fable.root.position, 1.37)) < 35) {
      walk('picnic')
      return
    }
    const projected = sc.project(point(1, 0), 0).x - sc.project(point(0, 0), 0).x
    if (!sc.room && visitor && distance(p, sc.project(stroll.at, 1.25)) < Math.max(24, projected * 0.99)) {
      walk('resident')
      return
    }
    const inMeadow = sc.room === 'meadow'
    if (inMeadow && distance(p, sc.project(can, 0.55)) < Math.max(22, projected * 0.95)) {
      walk('pond')
      return
    }
    for (const { place, art, meadow } of signs) {
      if (meadow !== inMeadow) continue
      const { center, height, width } = art
      const v = sc.project(center, height)
      const w = width * projected
      if (Math.hypot((p.x - v.x) / w, (p.z - v.z) / (w * (place === 'inn' ? 1.02 : 0.84))) < 1) {
        walk(place)
        return
      }
    }
    setSigns(false)
    path = (inMeadow ? meadowRoute! : route)(pos, sc.pick(p.x, p.z))
    destination = undefined
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || sheet.open) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, point(e.clientX, e.clientY))
    if (pointers.size === 1) {
      origin = point(e.clientX, e.clientY)
    } else {
      const [a, b] = pointers.values()
      pinch = distance(a, b) / sc.zoom()
      drag = origin = undefined
    }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return
    const p = point(e.clientX, e.clientY)
    pointers.set(e.pointerId, p)
    if (pointers.size === 2 && pinch) {
      const [a, b] = pointers.values()
      sc.setZoom(distance(a, b) / pinch)
    } else if (origin) {
      const d = distance(p, origin)
      if (d > 10 || drag) {
        const factor = Math.max(d, 35)
        drag = point((p.x - origin.x) / factor, (p.z - origin.z) / factor)
        path = []
        destination = undefined
        if (!sc.indoors) setSigns(false)
      }
    }
  })
  canvas.addEventListener('pointerup', (e) => {
    if (pointers.delete(e.pointerId) && origin && !drag && !sheet.open && !direct) tap(point(e.clientX, e.clientY))
    origin = drag = undefined
  })
  canvas.addEventListener('pointercancel', stop)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      sc.setZoom(sc.zoom() * Math.exp(-e.deltaY * 0.0017))
    },
    { passive: false },
  )
  // Browsers treat movement keys and Escape as keyboard navigation, even
  // when focus just returned to a button the player tapped.
  window.addEventListener('pointerdown', () => document.body.classList.add('game-input'), true)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') {
      document.body.classList.remove('game-input')
      return
    }
    if (sheet.open || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toLowerCase()
    if (k.length === 1 && !hooks.shortcuts()) return
    if (direct && (k === 'e' || k === '?' || k === 'l')) {
      if (k === 'e' && !e.repeat) use?.()
      return
    }
    if (k === '?' || k === 'l') {
      if (!e.repeat) hooks.menu(k === '?' ? 'help' : 'labels')
    } else if (walkKeys.includes(k)) {
      if (e.repeat) return
      keys.add(k)
      path = []
      destination = undefined
      if (!sc.indoors) setSigns(false)
      e.preventDefault()
    } else if (k === 'e' && near && !e.repeat) hooks.arrive(near)
    else if (k === 'escape') {
      if (e.repeat) return
      // Sailing home can open a guest letter on this same keystroke.
      e.preventDefault()
      stop()
      if (sc.room || direct) hooks.back()
      else setSigns(false)
    } else if (k === '0') sc.setZoom(1)
    else if (k === '+' || k === '=') sc.setZoom(sc.zoom() + 0.19)
    else if (k === '-') sc.setZoom(sc.zoom() - 0.19)
    else return
    document.body.classList.add('game-input')
  })
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  window.addEventListener('blur', stop)

  document.addEventListener('visibilitychange', () => {
    stop()
    last = 0
  })
  function advance(dt: number) {
    let reached: typeof destination
    const before = pos
    const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const v = drag ?? point(key('d', 'arrowright') - key('a', 'arrowleft'), key('s', 'arrowdown') - key('w', 'arrowup'))
    const busy = direct?.(pos, v, dt)
    if (busy && pos !== before) return
    if (!busy && (keys.size || drag)) {
      const step = (speed * dt) / Math.max(1, Math.hypot(v.x, v.z))
      const slices = Math.ceil(step / 0.1)
      if (sc.indoors) pos = floor(point(pos.x + v.x * step, pos.z + v.z * step))
      else for (let i = 0; i < slices; i++)
        pos = moveBy(pos, (v.x * step) / slices, (v.z * step) / slices,
          sc.island ? islandWalkable : sc.room === 'meadow' ? meadowWalkable : undefined)
    } else if (path.length) {
      pos = followPath(pos, path, speed * dt)
      if (!path.length && destination) {
        reached = destination
        destination = undefined
      }
    }
    const moved = distance(before, pos)
    if (moved > 0.0001) {
      lastMove = now
      yaw = Math.atan2(pos.x - before.x, pos.z - before.z)
    } else if (facing !== undefined) yaw = facing
    else if (now - lastMove > 1.1) yaw = 0
    sc.position(pos)
    if (visitor) stroll.update(pos, dt, destination === 'resident')
    if (!direct) nearby()
    const greeting = near === 'pip' || near === 'fable' || near === 'resident' || (near === 'picnic' && fableSettled(state))
    sc.player.update(now, dt, dt ? moved / dt : 0, yaw, greeting)
    if (typeof reached === 'function') reached()
    else if (reached) hooks.arrive(reached)
  }
  let dirty = true,
    paused = false
  canvas.addEventListener('webglcontextlost', () => {
    paused = true
    stop()
    hooks.notice('Restoring the garden…')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    paused = false
    dirty = true
    sc.resize()
    hooks.notice('Welcome back')
  })
  window.addEventListener('resize', () => {
    sc.resize()
    dirty = true
  })
  function tick(stamp: number) {
    requestAnimationFrame(tick)
    const dt = last ? clamp((stamp - last) * 0.001, 0, 0.105) : 0
    if (last && dt < 0.015) return
    last = stamp
    const panel = sheet.open ? sheet.dataset.panel : undefined
    const opening = panel === 'welcome' || panel === 'first-quest'
    if (paused || (sheet.open && !dirty && !opening) || !canvas.clientWidth || !canvas.clientHeight) return
    dirty = false
    now += dt
    if (opening) {
      sc.player.update(now, dt, 0, 0, true)
      const tour = panel === 'welcome' && !reduced.matches
      sc.opening(tour ? smooth(0, 4.2, now) : 1, panel === 'first-quest')
      sc.render(now)
      return
    }
    if (!sheet.open) advance(dt)
    const showing = !sc.room && revealAt > 0 && now >= revealAt
    if (showing) {
      if (now >= revealAt + 0.52) sc.shop.setOpen(true)
      if (now > revealAt + 2.84) revealAt = 0
    }
    const focusBakery = showing && !reduced.matches
    sc.frame(focusBakery ? bakery : pos, 1 - Math.exp(-dt * (showing ? 4 : 6)), focusBakery)
    overlays()
    sc.render(now)
  }
  tick(performance.now())
  return {
    route,
    face(angle?: number) { facing = angle },
    steerWith(handler?: Steering, interact?: () => void) {
      use = interact
      facing = undefined
      stop()
      direct = handler
    },
    walk,
    stop,
    refresh,
    visit,
    exit: exitRoom,
    onGrounds,
    location: () => ({ room: sc.room, at: pos, labels: showSigns, zoom: sc.zoom() }),
    jump(room: string, at?: Point, labels = !!room, zoom = 1) {
      revealAt = 0
      open = state.total >= wings[0].at
      sc.shop.setOpen(open)
      visit(room, at)
      refresh()
      setSigns(labels)
      sc.setZoom(zoom)
      sc.frame(pos, 1)
    },
    position: () => sc.room === 'meadow' ? pos : groundsPosition(),
    resident: () => visitor,
    join(wing: Wing) {
      updateVisitor(false, wing)
    },
    part: stroll.part,
    spotLabel: (place: Place) => {
      if (place in finds) return finds[place as Find].action
      if (place === 'jetty') return 'Island ferry'
      if (furniture.includes(place as Furnishing)) {
        const key = place as Furnishing
        return 'Change ' + key + ' · ' + furnishings[key][state.album.decor[key]]
      }
      if (place in meadowPlaces) return meadowPlaces[place as MeadowPlace].name
      if (!sc.room && place === 'resident') return visitor?.host ?? ''
      if (place === 'exit') return exitsOutside() ? 'Go outside' : 'Return to lobby'
      return insideSigns.find((s) => s.id === place)?.name ?? ''
    },
    celebrate: () => {
      sc.player.celebrate()
      lastMove = 0
      yaw = 0
    },
    interact: () => {
      if (near) hooks.arrive(near)
    },
    toggleLabels: () => {
      setSigns(!showSigns)
      if (!sc.indoors) sc.setZoom(1)
      hooks.notice(showSigns && !sc.indoors ? 'Choose a place to walk there' : '')
    },
  }
}
